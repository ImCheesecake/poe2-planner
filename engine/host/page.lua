-- Runs a script of the engine in the page, in LuaJIT. The page calls start and ask, and gets the script's answer back, or ""
-- while the script gives the page a turn. The script reads questions from io.stdin and answers with print, as on the computer.
local PLACES = { POE2_LUA = "/engine", POE2_REQUEST = "/request.json" }
local getenv = os.getenv
function os.getenv(name) return PLACES[name] or getenv(name) end

-- PoB2 tunes LuaJIT's compiler, which a browser can't have.
jit.opt = jit.opt or { start = function() end }

-- PoB2 uses lua-utf8 for text boxes, which nobody sees here, and to put separators in numbers, which are plain characters.
package.loaded["lua-utf8"] = setmetatable({}, { __index = string })

-- The scripts answer by printing a line that starts with this. Everything else is what PoB2 tells its own console.
local ANSWER, answer = "@@ANSWER ", nil
function print(text)
	if type(text) == "string" and text:sub(1, #ANSWER) == ANSWER then answer = text:sub(#ANSWER + 1) end
end

-- Reading the next question waits in the page, not in here.
io.stdin = { lines = function() return function() return coroutine.yield() end end }

-- A script that can't go on answers why, then ends.
function os.exit() error("ended", 0) end

-- Gives the page a turn ten times a second, and says whether it wants the question that is running to stop.
local turn = 0
function pageStops()
	if os.clock() - turn < 0.1 then return false end
	local said = coroutine.yield()
	turn = os.clock()
	return said == "stop"
end

local script
local function resume(...)
	answer = nil
	local ok, problem = coroutine.resume(script, ...)
	if not ok and not answer then error(debug.traceback(script, tostring(problem)), 0) end
	if coroutine.status(script) == "dead" and not answer then error("PoB2 stopped.", 0) end
	return answer or ""
end

function start(path)
	script = coroutine.create(assert(loadfile(path)))
	return resume()
end

function ask(question)
	return resume(question)
end
