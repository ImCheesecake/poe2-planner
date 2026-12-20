-- Finding, taking and refunding passive nodes, with the colour rules PoB2 and the game use.
local tree = {}

function tree.isPlain(node)
	return not node.ascendancyName and node.type ~= "ClassStart" and node.type ~= "AscendClassStart"
end

function tree.describe(node)
	return {
		id = node.id,
		name = node.dn,
		type = node.type,
		colour = lib.COLOUR_NAMES[node.allocMode or 0],
		text = table.concat(node.sd or {}, " / "),
	}
end

-- Points spent per colour, without the ascendancy.
function tree.count()
	local count = { normal = 0, red = 0, green = 0 }
	for _, node in pairs(build.spec.allocNodes) do
		if tree.isPlain(node) then
			local colour = lib.COLOUR_NAMES[node.allocMode or 0]
			count[colour] = (count[colour] or 0) + 1
		end
	end
	return count
end

-- Shortest path in one colour: a normal point can't continue from a red or green node.
function tree.path(node, colour)
	return build.spec:GetAllocationPath(node, lib.COLOURS[colour])
end

local function matches(node, wanted)
	return node.id == tonumber(wanted) or node.dn and node.dn:lower() == tostring(wanted):lower()
end

local function listIds(nodes)
	local lines = {}
	for _, node in ipairs(nodes) do
		lines[#lines + 1] = node.id .. " (" .. (lib.COLOUR_NAMES[node.allocMode or 0]) .. ", " .. table.concat(node.sd or {}, " / ") .. ")"
	end
	return table.concat(lines, "; ")
end

function tree.findTaken(wanted)
	local found = {}
	for _, node in pairs(build.spec.allocNodes) do
		if matches(node, wanted) then
			found[#found + 1] = node
		end
	end
	if #found == 0 then
		lib.fail("You don't have a node called '" .. wanted .. "'.")
	elseif #found > 1 then
		lib.fail("You have " .. #found .. " nodes called '" .. wanted .. "'. Use the id: " .. listIds(found))
	end
	return found[1]
end

-- The closest free node with that name that this colour can reach.
function tree.findFree(wanted, colour)
	local best, bestPath, exists
	for _, node in pairs(build.spec.nodes) do
		if matches(node, wanted) and tree.isPlain(node) and not node.alloc then
			exists = true
			local path = tree.path(node, colour)
			if path and (not bestPath or #path < #bestPath) then
				best, bestPath = node, path
			end
		end
	end
	if not best then
		lib.fail(exists and ("'" .. wanted .. "' can't be reached with " .. colour .. " points.")
			or ("There is no free node called '" .. wanted .. "'."))
	end
	return best, bestPath
end

function tree.take(node, path, colour)
	build.spec.allocMode = lib.COLOURS[colour]
	build.spec:AllocNode(node, path)
end

-- Refunds a node and everything that only hangs on to the tree through it.
function tree.refund(node)
	build.spec:DeallocNode(node)
end

return tree
