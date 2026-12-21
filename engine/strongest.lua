-- The search for the supports that are strongest together: keeps the best few sets of each size and tries the most useful
-- supports on each of them. These two give the same three sets as all supports and 12 sets a size did, tried on five
-- characters, in a sixth of the time.
local MOST_USEFUL, SETS_KEPT = 16, 6

return function(gems)
	-- As a share of the old, which can be below zero for a number where less is better.
	local function gainOver(new, old) return new > old and (new - old) / math.abs(old) or 0 end
	local function rounded(score) return math.floor(score * 100 + 0.5) end

	-- The supports that add something by themselves or next to the ones you have, most useful first, then the ones you have.
	local function useful(group, score, isAllowed)
		local start, own, pool = (score({})), {}, {}
		for index, entry in ipairs(gems.supports(group)) do own[index] = entry.gemData end
		for _, gem in ipairs(gems.fitting(group)) do
			if isAllowed(gem) then
				local with = { gem }
				for _, other in ipairs(own) do
					if not gems.sameFamily(other, gem) then with[#with + 1] = other end
				end
				local gain = math.max(gainOver(score({ gem }), start), gainOver(score(with), score({ unpack(with, 2) })))
				if gain > 0 then pool[#pool + 1] = { gem = gem, gain = gain } end
			end
		end
		table.sort(pool, function(a, b)
			if a.gain ~= b.gain then return a.gain > b.gain end
			return a.gem.name < b.gem.name
		end)
		local found = {}
		for index = 1, math.min(#pool, MOST_USEFUL) do found[index] = pool[index].gem end
		for _, gem in ipairs(own) do
			local isIn = false
			for _, other in ipairs(found) do isIn = isIn or other.id == gem.id end
			if not isIn then found[#found + 1] = gem end
		end
		return found, start
	end

	-- Every set of one more, the best ones first. A support only goes in when it adds to the set, or when it is one you have
	-- and takes nothing away: a set that nothing goes in stays as it is, with a socket free.
	local function longer(group, sets, pool, score)
		local found, seen = {}, {}
		for _, from in ipairs(sets) do
			local grew = false
			for _, gem in ipairs(pool) do
				local clash, ids = false, { gem.id }
				for _, other in ipairs(from.gems) do
					clash, ids[#ids + 1] = clash or gems.sameFamily(other, gem), other.id
				end
				table.sort(ids)
				local key = table.concat(ids, "|")
				if not clash and not seen[key] then
					local set = { gems = { gem, unpack(from.gems) }, yours = 0 }
					set.score, set.output = score(set.gems)
					for _, one in ipairs(set.gems) do set.yours = set.yours + (gems.holds(group.gemList, one.id) and 1 or 0) end
					seen[key] = set
				end
				local set, isYours = not clash and seen[key], gems.holds(group.gemList, gem.id)
				local more = set and rounded(set.score) - rounded(from.score)
				if set and (more > 0 or isYours and more == 0) then
					grew = true
					if not set.found then set.found, found[#found + 1] = true, set end
				end
			end
			if not grew then found[#found + 1] = from end
		end
		-- Of two sets that give the same, the one with more of your own supports.
		table.sort(found, function(a, b)
			local one, other = rounded(a.score), rounded(b.score)
			if one ~= other then return one > other end
			return a.yours > b.yours
		end)
		return { unpack(found, 1, SETS_KEPT) }
	end

	-- The last search, so the next size goes on from the one before. key is everything the search depends on.
	local last = {}

	-- The best sets of this size. score(set) gives what a set is worth, and what PoB2 measured with it.
	return function(key, group, size, score, isAllowed)
		if last.key ~= key or last.size > size then
			local pool, start = useful(group, score, isAllowed)
			last = { key = key, size = 0, pool = pool, sets = { { gems = {}, score = start, yours = 0 } } }
		end
		while last.size < size do
			last.sets = longer(group, last.sets, last.pool, score)
			last.size = last.size + 1
		end
		return last.sets, #last.pool
	end
end
