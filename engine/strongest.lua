-- The search for the supports that are strongest together: keeps the best few sets of each size and tries the most useful
-- supports on each of them. These two give the same three sets as all supports and 12 sets a size did, tried on five
-- characters, in a sixth of the time.
local MOST_USEFUL, SETS_KEPT = 16, 6

return function(gems)
	-- As a share of the old, which can be below zero for a number where less is better.
	local function gainOver(new, old) return new > old and (new - old) / math.abs(old) or 0 end

	-- The supports that add something by themselves or next to the ones you have, most useful first.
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
		for index, entry in ipairs(pool) do pool[index] = index <= MOST_USEFUL and entry.gem or nil end
		return pool
	end

	-- Every set of one more, the best ones first.
	local function longer(group, sets, pool, score)
		local found, seen = {}, {}
		for _, from in ipairs(sets) do
			for _, gem in ipairs(pool) do
				local clash, ids = false, { gem.id }
				for _, other in ipairs(from.gems) do
					clash, ids[#ids + 1] = clash or gems.sameFamily(other, gem), other.id
				end
				table.sort(ids)
				local key = table.concat(ids, "|")
				if not clash and not seen[key] then
					seen[key] = true
					local set = { gems = { gem, unpack(from.gems) }, yours = 0 }
					set.score, set.output = score(set.gems)
					for _, one in ipairs(set.gems) do set.yours = set.yours + (gems.holds(group.gemList, one.id) and 1 or 0) end
					found[#found + 1] = set
				end
			end
		end
		-- Of two sets that give the same, the one with more of your own supports.
		table.sort(found, function(a, b)
			local one, other = math.floor(a.score * 100 + 0.5), math.floor(b.score * 100 + 0.5)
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
			last = { key = key, size = 0, pool = useful(group, score, isAllowed), sets = { { gems = {} } } }
		end
		while last.size < size do
			local sets = longer(group, last.sets, last.pool, score)
			last.size = last.size + 1
			if #sets > 0 then last.sets = sets end
		end
		return last.sets, #last.pool
	end
end
