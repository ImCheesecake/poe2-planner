// Runs one Lua script in the browser and passes questions to it. The script reads them with io.stdin:lines(), as it does on
// the computer, and every read hands control back to the page until the next question.
#include <math.h>
#include <stdint.h>
#include <emscripten.h>
#include "lauxlib.h"
#include "lua.h"
#include "lualib.h"

static lua_State *script;

EM_JS(void, give_answer, (const char *text, size_t length), { Module.answer(UTF8ToString(text, length)); });
EM_JS(void, give_error, (const char *text), { Module.failed(UTF8ToString(text)); });

static int answer(lua_State *L) {
	size_t length;
	const char *text = luaL_checklstring(L, 1, &length);
	give_answer(text, length);
	return 0;
}

// LuaJIT's bit library: whole numbers of 32 bits, and every result has a sign.
static uint32_t bits(lua_State *L, int index) { return (uint32_t)(int64_t)llrint(luaL_checknumber(L, index)); }
static int give(lua_State *L, uint32_t value) { return lua_pushnumber(L, (int32_t)value), 1; }

static int tobit(lua_State *L) { return give(L, bits(L, 1)); }
static int bnot(lua_State *L) { return give(L, ~bits(L, 1)); }

#define OVER_ALL(name, operator)                                                      \
	static int name(lua_State *L) {                                                   \
		uint32_t value = bits(L, 1);                                                  \
		for (int index = lua_gettop(L); index > 1; index--) value operator bits(L, index); \
		return give(L, value);                                                        \
	}
OVER_ALL(band, &=)
OVER_ALL(bor, |=)
OVER_ALL(bxor, ^=)

#define SHIFT(name, result)                                        \
	static int name(lua_State *L) {                                \
		uint32_t value = bits(L, 1), by = bits(L, 2) & 31;         \
		return give(L, result);                                    \
	}
SHIFT(lshift, value << by)
SHIFT(rshift, value >> by)
SHIFT(arshift, (uint32_t)((int32_t)value >> by))
SHIFT(rol, value << by | value >> (-by & 31))
SHIFT(ror, value >> by | value << (-by & 31))

static const luaL_Reg BIT[] = {
	{"tobit", tobit}, {"bnot", bnot}, {"band", band}, {"bor", bor}, {"bxor", bxor}, {"lshift", lshift},
	{"rshift", rshift}, {"arshift", arshift}, {"rol", rol}, {"ror", ror}, {NULL, NULL},
};

static int resume(int arguments) {
	int status = lua_resume(script, NULL, arguments);
	if (status == LUA_YIELD) return 1;
	if (status != LUA_OK) {
		luaL_traceback(script, script, lua_tostring(script, -1), 0);
		give_error(lua_tostring(script, -1));
	}
	return 0;
}

// Both return 1 while the script waits for a question.
EMSCRIPTEN_KEEPALIVE int start(const char *like_luajit, const char *path) {
	lua_State *L = luaL_newstate();
	luaL_openlibs(L);
	luaL_newlib(L, BIT);
	lua_setglobal(L, "bit");
	lua_pushcfunction(L, answer);
	lua_setglobal(L, "giveAnswer");
	if (luaL_dofile(L, like_luajit)) return give_error(lua_tostring(L, -1)), 0;
	script = lua_newthread(L);
	if (luaL_loadfile(script, path)) return give_error(lua_tostring(script, -1)), 0;
	return resume(0);
}

EMSCRIPTEN_KEEPALIVE int ask(const char *question) {
	lua_settop(script, 0);
	lua_pushstring(script, question);
	return resume(1);
}
