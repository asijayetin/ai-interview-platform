# Coding Practice sources

The bundled catalog identifies problems by their LeetCode IDs. Titles and
problem metadata are derived from the public LeetCode problem catalog as
represented in https://github.com/doocs/leetcode and
https://github.com/Sanchit586/LC_Qbank_updated. LeetCode problem statements
remain the property of their respective owners. Links can be formed as
https://leetcode.com/problems/{slug}/.

Reference implementations come from https://github.com/doocs/leetcode
(CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/) and, where
needed, https://github.com/kamyu104/LeetCode-Solutions (MIT).
Adaptations include input/output drivers, formatting and test integration.
See upstream repositories for contributor attribution.

The build script checks source examples against a Python reference and
constructs additional distinct cases where needed. Reference code stays
server-side. The catalog is used only by Coding Practice sessions; the DSA
Sheet and timed coding interviews retain their existing question flows.

To rebuild, place the upstream archives in server/.bank-work as doocs.zip,
solutions.zip and newbank.zip, respectively. The bundled JSON is sufficient
for normal operation without a network request to the catalog providers.
