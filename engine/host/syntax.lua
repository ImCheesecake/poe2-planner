-- Every form of the new syntax, with the answer LuaJIT gives. src/engine/syntax.test.ts runs it.
local function same(name, got, wanted)
	if got ~= wanted then error(name .. ": " .. tostring(got) .. " instead of " .. tostring(wanted), 0) end
end
local count, total, word, half = 1, { n = 2, { 5 } }, "a", 9
count += 2 * 3
total.n -= 1
total[1][1] *= count - 1
word ..= "b" .. count
half /= 2
same("+=", count, 7) same("-=", total.n, 1) same("*=", total[1][1], 30) same("..=", word, "ab7") same("/=", half, 4.5)
half %= 2
same("%=", half, 0.5)
someGlobal = 1
someGlobal += 1
same("+= on a global", someGlobal, 2)
local calls = 0
local function place() calls += 1 return total end
place().n += 5
same("the place is worked out once", calls, 1) same("the place keeps the sum", total.n, 6)
local function raise() count += 1 end
raise()
same("+= on an upvalue", count, 8)

local there, gone = { a = { b = { c = 3 } }, f = function(_, x) return x and x + 1 end, no = false }, nil
same("?.", there?.a.b.c, 3) same("?. on nothing", gone?.a, nil) same("?. in between", there.x?.b, nil)
same("?.[", there?.["a"].b?.["c"], 3) same("?.( on nothing", there.g?.(1), nil) same("?.:", there?.:f(4), 5)
same("?. in a sum", (gone?.a or 10) + (there.a?.b.c or 1), 13) same("false stays false", there?.no, false)
same("?. as an argument", select("#", gone?.a, there?.a.b.c), 2)
local reached = { gone?.a, there?.a.b.c, n = there.a?.b.c }
same("?. in a table", reached[2] + reached.n, 6)
gone?.a()
there?.f(1)
same("?. twice", there.a?.b?.c == 3 and not there.z?.b?.c, true)
if not gone?.a then count += 1 end
same("?. in a condition", count, 9)
same("?. on false is an error", pcall(function() return there.no?.x end), false)

-- "?." ends the whole chain in today's LuaJIT. The one in PoB2 0.26.0 still goes on to the next step and stops on it.
if jit.version == "Lua 5.2" then same("?. ends the chain", gone?.a.b.c == nil and there.x?.b.c, nil) end

local double, either = x -> x * 2, { __index = |_, key| -> there[key] or key }
same("x ->", double(4), 8) same("|a, b| ->", setmetatable({}, either).what, "what") same("|| ->", (|| -> 5)(), 5)
same("-> do", (|a, ...| -> do local b = a return b + select("#", ...) end)(1, 2, 3), 3)
same("a - > stays", 5 - -2 > 6 and 1 or 2, 1)

local odd, tried = 0, {}
for i = 1, 6 do
	local kept = i
	if i % 2 == 0 then continue end
	tried[#tried + 1] = function() return kept end
	odd += i
end
same("continue", odd, 9) same("continue keeps what a function holds", tried[2]() + tried[3](), 8)
for _, i in ipairs({ 1, 2, 3 }) do
	for j = 1, 3 do if j == 2 then continue end odd += 1 end
	if i == 2 then continue end
	odd += 10
end
same("continue in a loop in a loop", odd, 35)
local i = 0
while i < 5 do i += 1 if i > 2 then continue end odd += 100 end
repeat i -= 1 if i == 3 then continue end odd += 1000 until i == 0
same("continue in while and repeat", odd, 4235)
for step = 1, 2 do if step == 1 then goto continue end odd += 1 ::continue:: end
same("a label called continue", odd, 4236)
local continue = 4
continue = continue + 1
same("a variable called continue", continue, 5)
const fixed = 4
const first, second = 1, 2
const function three() return first + second end
same("const", fixed + three(), 7)
local const = 6
const = const + 1
same("a variable called const", const, 7)
same("%+ in gsub", (("a b"):gsub(" ", "%+")), "a+b")
same("_ENV is a name like any other", (function() local _ENV = nil return type(table) end)(), "table")
same("%d", ("%d %d"):format(3e9, 2.5), "3000000000 2") same("%d of too much", (pcall(string.format, "%d", math.huge)), true)
same("bit", bit.band(-1, 0xFF) + bit.bnot(0) + bit.lshift(1, 31), 254 - 2147483648)
print('@@ANSWER "every form works in ' .. jit.version .. '"')
