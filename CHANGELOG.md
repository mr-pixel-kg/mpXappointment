# Changelog

## [0.14.0](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.13.1...v0.14.0) (2026-12-10)


### Features

* add optional contact fields to personal information form step ([b72779e](https://github.com/mr-pixel-kg/mpXappointment/commit/b72779e2d8368b34e04ee52dd28d65198222739c))


### Bug Fixes

* center booking form stepper with equal-width steps ([610f4df](https://github.com/mr-pixel-kg/mpXappointment/commit/610f4dfca818287e130c9169d7f4f4ac41273eb7))

## [0.13.1](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.13.0...v0.13.1) (2026-12-09)


### Bug Fixes

* align form and calendar permissions with organization roles and ui ([7a477a1](https://github.com/mr-pixel-kg/mpXappointment/commit/7a477a1e364e4a4500d5f3c1b282dbdab9567ccf))

## [0.13.0](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.12.1...v0.13.0) (2026-12-09)


### Features

* add group booking links ([f3c4382](https://github.com/mr-pixel-kg/mpXappointment/commit/f3c438227d56d6a24ccd6062e11c5eeb4ca991a5))

## [0.12.1](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.12.0...v0.12.1) (2026-12-09)


### Bug Fixes

* **dashboard:** show promoted booking links badge on every calendar ([e0bdc68](https://github.com/mr-pixel-kg/mpXappointment/commit/e0bdc6865d9e6af6cf74b44a5d3e03fe3fc833ad))


### Code Refactoring

* **dashboard:** declutter home statistics ([e8d3de5](https://github.com/mr-pixel-kg/mpXappointment/commit/e8d3de5768d273d130c9b1b78ba36771e679da15))
* **dashboard:** merge personal settings tabs ([a7ac057](https://github.com/mr-pixel-kg/mpXappointment/commit/a7ac057b772af2f2879386933f6d86a050e6b450))
* **dashboard:** redesign import and export ([bd7d2f2](https://github.com/mr-pixel-kg/mpXappointment/commit/bd7d2f2c8092e84366f5b3722ab43b5199180296))
* **dashboard:** simplify shell, status and auth screens ([097daa0](https://github.com/mr-pixel-kg/mpXappointment/commit/097daa005d48ffe307f270f04d3bade72c5f1894))

## [0.12.0](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.11.0...v0.12.0) (2026-12-09)


### Features

* add admin impersonation and survive api restarts without logout ([05d9971](https://github.com/mr-pixel-kg/mpXappointment/commit/05d997181fac2ffb1b9601e697be862431a6fddb))
* report booking render failures in readiness and registry ([759333a](https://github.com/mr-pixel-kg/mpXappointment/commit/759333aea40daecf032ef86b70defd8afb54cbf7))


### Bug Fixes

* **api:** check booking readiness in the booking health endpoint ([4a30615](https://github.com/mr-pixel-kg/mpXappointment/commit/4a306154f94438da0f458358c16087f19a4ce32d))

## [0.11.0](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.10.0...v0.11.0) (2026-12-09)


### Features

* add slug redirects and aliases so renamed booking links keep working ([d4cd33f](https://github.com/mr-pixel-kg/mpXappointment/commit/d4cd33fa7e6d585b4e54b1b0b91a2f221c0580a4))


### Bug Fixes

* **deps:** align typescript to 6.0.3 so booking loads a single pinia ([a8acbbb](https://github.com/mr-pixel-kg/mpXappointment/commit/a8acbbb1c3c5d1394bdaf52c268607475f5b8d4a))

## [0.10.0](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.9.1...v0.10.0) (2026-12-09)


### Features

* allow promoting booking links of private calendars to the organization ([c91d8d5](https://github.com/mr-pixel-kg/mpXappointment/commit/c91d8d5c9f842cd206a081dd2d5a182ae722a1f1))


### Bug Fixes

* **booking:** register embed layout via app:resolve to avoid duplicate warning ([459ee67](https://github.com/mr-pixel-kg/mpXappointment/commit/459ee679ef1e49f6d18bf550f64ef94d82934d13))
* **dashboard:** generate vite-envs types before docker build ([4b230ab](https://github.com/mr-pixel-kg/mpXappointment/commit/4b230abcfd7c4d04179295cff1c335858badea4b))
* switch minio image to maintained pgsty fork ([772ee39](https://github.com/mr-pixel-kg/mpXappointment/commit/772ee39733b772d64a16e7dd975739f1674736da))

## [0.9.1](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.9.0...v0.9.1) (2026-08-06)


### Code Refactoring

* harden external calendar availability checks ([8ca4210](https://github.com/mr-pixel-kg/mpXappointment/commit/8ca4210ec63a576a00b6379e62f91aaf8279a8e8))

## [0.9.0](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.8.0...v0.9.0) (2026-08-06)


### Features

* add all-day appointment and override support ([d19f137](https://github.com/mr-pixel-kg/mpXappointment/commit/d19f1379403d6e43282f1748bc6ab6e49776209b))
* add dashboard update notifier with version polling ([c27b2db](https://github.com/mr-pixel-kg/mpXappointment/commit/c27b2db7c91cf133bc7832fba78fca0198b74b68))
* add date range booking availability ([dc197e4](https://github.com/mr-pixel-kg/mpXappointment/commit/dc197e447ba3f02c9192301ce56bcd858c11421d))
* add ms calendar availability blocking & date-range ([8b6a172](https://github.com/mr-pixel-kg/mpXappointment/commit/8b6a172eaea5620398be4694c6ee4f559fe9fb15))
* allow shared mail templates across languages ([101fd3e](https://github.com/mr-pixel-kg/mpXappointment/commit/101fd3eac983bfceb3a5df404764994ff1aa42ae))
* **microsoft-calendar:** add free-event availability windows support ([a9ba17b](https://github.com/mr-pixel-kg/mpXappointment/commit/a9ba17b3abd3b451249e37ea6f703826350b7c3a))


### Bug Fixes

* dto default value overrides on update ([90c254d](https://github.com/mr-pixel-kg/mpXappointment/commit/90c254df038c069eefb12362c1cdaf035d477e36))


### Code Refactoring

* improve numeric form input ux and validation ([c94f0bd](https://github.com/mr-pixel-kg/mpXappointment/commit/c94f0bdd32b5039148ffa9811a0764f3f37a0c64))


### Tests

* add span availability and dst tests ([56e10bb](https://github.com/mr-pixel-kg/mpXappointment/commit/56e10bb74741b066e5d0af63705d9e6365c43dbb))

## [0.8.0](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.7.1...v0.8.0) (2026-08-04)


### Features

* add customizable appointment email templates ([#711](https://github.com/mr-pixel-kg/mpXappointment/issues/711)) ([6f25645](https://github.com/mr-pixel-kg/mpXappointment/commit/6f25645bca3c5d420d294a8c211a934e2bd82479))


### Bug Fixes

* missing legal info object ([23db61a](https://github.com/mr-pixel-kg/mpXappointment/commit/23db61a3db6d01ac784bfa3479b5c60c60867ed8))

## [0.7.1](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.7.0...v0.7.1) (2026-07-01)


### Documentation

* update changelog ([ca02207](https://github.com/mr-pixel-kg/mpXappointment/commit/ca02207753f5d6a245554c82ae8d625374e220d6))


### Code Refactoring

* **plugin:** busy schedule status check for microsoft plugin ([1b1438b](https://github.com/mr-pixel-kg/mpXappointment/commit/1b1438b66fcab4837657274a370b9df8e25f6b4a))

## [0.7.0](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.6.0...v0.7.0) (2026-06-23)


### Features

* persist and restore last selected organization ([8412606](https://github.com/mr-pixel-kg/mpXappointment/commit/8412606bb243f28a6fd30ec2ac0f987eddfd9f4d))
* **router:** preserve return state and add back button ([78d9a63](https://github.com/mr-pixel-kg/mpXappointment/commit/78d9a6321f1c00e39139880a5d56c35d471fd767))


### Code Refactoring

* revamp calendar availability editor ([a6aecc9](https://github.com/mr-pixel-kg/mpXappointment/commit/a6aecc92ace408b934d7f88932e7bfe8582a1032))

## [0.6.0](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.5.1...v0.6.0) (2026-06-19)


### Features

* add api keys ([22275ec](https://github.com/mr-pixel-kg/mpXappointment/commit/22275eca2b6e942f664e91bf2501d581cc077239))
* **plugins:** add google calendar ([#702](https://github.com/mr-pixel-kg/mpXappointment/issues/702)) ([a6893f9](https://github.com/mr-pixel-kg/mpXappointment/commit/a6893f96165e457e1424f6b0eec6e93455513718))


### Bug Fixes

* **plugins:** dynamic plugin config model oauth ([9d48c8a](https://github.com/mr-pixel-kg/mpXappointment/commit/9d48c8acde99e0b8589d62ad0cdd5741b3717270))


### Documentation

* update changelog ([f125720](https://github.com/mr-pixel-kg/mpXappointment/commit/f1257208b9dce907611b8f7468815f5121980ccd))

## [0.5.1](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.5.0...v0.5.1) (2026-06-10)


### Bug Fixes

* cant import when role owner exists in file ([6c9a10c](https://github.com/mr-pixel-kg/mpXappointment/commit/6c9a10c0ff9f0208f85f3cda5bf1e8e078eb9d02))


### Documentation

* add changelog entries for import/export redesign and owner import fix ([eeac6a2](https://github.com/mr-pixel-kg/mpXappointment/commit/eeac6a2f1aec1f4fd8126eefec4d95657492e084))
* add changelog.md ([4d56da0](https://github.com/mr-pixel-kg/mpXappointment/commit/4d56da0c1ba4f59dd71ff4c3f0d8e1150178f283))


### Code Refactoring

* export and import view design cleanup and improvement ([ef7c472](https://github.com/mr-pixel-kg/mpXappointment/commit/ef7c472cd1f8ba39410bb33f595f250e760e5dac))
* import summary layout and styles ([d522829](https://github.com/mr-pixel-kg/mpXappointment/commit/d522829f4520981111ffe0341e94751f81753fdf))


### Continuous Integration

* fix missing checkout for deploy portainer ([846b046](https://github.com/mr-pixel-kg/mpXappointment/commit/846b0467e8d213b8c44bcbcd80d73e8b7984b4e2))
* migrate release pipeline to release please ([1e68772](https://github.com/mr-pixel-kg/mpXappointment/commit/1e68772146bd9849c091200b6f68fe8b50832d0c))

## [0.5.0](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.4.15...v0.5.0) (2026-05-26)


### Features

* **api:** scheduling policy ([969f308](https://github.com/mr-pixel-kg/mpXappointment/commit/969f3085374eae86fcdd0a9a067bea437df8c317))
* **booking:** add schedule policy and cancelation blocked logic ([0d5b757](https://github.com/mr-pixel-kg/mpXappointment/commit/0d5b757bc6ae27a2ca1187cd3da91e3119e77f7c))
* **dashboard:** schedule policy edit forms, management and override form ([400144a](https://github.com/mr-pixel-kg/mpXappointment/commit/400144abffeffd540af83321a0abb5cde8520c89))


### Documentation

* update changelog for schdule policy feature ([10c3821](https://github.com/mr-pixel-kg/mpXappointment/commit/10c3821cef3c893ec7f59f8f13a6b53f5ae22867))
* update changelogs ([c0ddaa5](https://github.com/mr-pixel-kg/mpXappointment/commit/c0ddaa5e2aba9a2b84c942accb0d043fc6968d41))


### Tests

* **api:** schedule policy coverage ([12327f4](https://github.com/mr-pixel-kg/mpXappointment/commit/12327f422ded0f347e8524a0aedc655534c27b21))

## [0.4.15](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.4.14...v0.4.15) (2026-05-20)


### Bug Fixes

* availability override didnt apply ([803c615](https://github.com/mr-pixel-kg/mpXappointment/commit/803c615a7a30388d64c8a7de37e0c736f0a103bb))


### Continuous Integration

* use de as default language for notify ([7b895dd](https://github.com/mr-pixel-kg/mpXappointment/commit/7b895dda9d7b364c5f6e1461e1ce71b12219e215))

## [0.4.14](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.4.13...v0.4.14) (2026-04-28)


### Features

* **booking:** [#658](https://github.com/mr-pixel-kg/mpXappointment/issues/658) ([9980900](https://github.com/mr-pixel-kg/mpXappointment/commit/9980900cdc99058a4c6380ed22833acffb005053))
* legal footer section in transactional mails ([78c90ba](https://github.com/mr-pixel-kg/mpXappointment/commit/78c90baa36a5df43b3dff3465db2034e5d4ac6b4))
* **microsoft-plugin:** nativ attendee in outlook ([46b0391](https://github.com/mr-pixel-kg/mpXappointment/commit/46b03913c68bceb759dbdc55fb5c550a8d4565b2))


### Bug Fixes

* **microsoft-plugin:** use timezone of calendar instead of generic utc for appointment ([35a8486](https://github.com/mr-pixel-kg/mpXappointment/commit/35a84861f28cd23da4d24242c68a25276a8822b4))
* **microsoft-plugin:** use timezone of calendar instead of generic utc for appointment ([f9a9486](https://github.com/mr-pixel-kg/mpXappointment/commit/f9a948645bea9ede256c2c545c3d5553d47b1851))
* og image secret token auto generation ([c93a3bd](https://github.com/mr-pixel-kg/mpXappointment/commit/c93a3bd23fb82984d53180a0fc3490451862a4bf))


### Documentation

* changelog add 0.4.13 ([4eebc03](https://github.com/mr-pixel-kg/mpXappointment/commit/4eebc0345bbd767a57ce115755057765f3626851))


### Continuous Integration

* default to german notify ([a139fa8](https://github.com/mr-pixel-kg/mpXappointment/commit/a139fa8fa1efc6b589c15c8348d4c6f7e1eb3dfb))

## [0.4.13](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.4.12...v0.4.13) (2026-04-13)


### Features

* **api:** meeting url from plugins used in mail templates ([bd51a2c](https://github.com/mr-pixel-kg/mpXappointment/commit/bd51a2c75268ac9279b2f21761be84cb29c255c3))


### Bug Fixes

* **api:** ignore deprecations v6 ([67c8833](https://github.com/mr-pixel-kg/mpXappointment/commit/67c883393a55ffff002e85f7bad1f519d260b9aa))
* blank space in mail source ([f5ed3f6](https://github.com/mr-pixel-kg/mpXappointment/commit/f5ed3f65d91e77b7746b48371a015493ae963644))
* shadcn typing ([f54fc64](https://github.com/mr-pixel-kg/mpXappointment/commit/f54fc642937f93818a7048805ea16847f85019b6))
* strict property init false ([a1061a9](https://github.com/mr-pixel-kg/mpXappointment/commit/a1061a9ecaa98d227f3c914d6ed0044bc8db82a0))
* typescript migration fix ([accc541](https://github.com/mr-pixel-kg/mpXappointment/commit/accc541111e474e490761a4dfccf5b6eab60a16d))


### Continuous Integration

* add notify action for discord and teams ([4a39688](https://github.com/mr-pixel-kg/mpXappointment/commit/4a396889c2dd2e184fdc905d3365524b6af13dde))
* replace version pin with major version ([26e5513](https://github.com/mr-pixel-kg/mpXappointment/commit/26e5513e59891b6ff6d53e2e8b03fb5ae928cba9))
* teams card full width notify ([959ea69](https://github.com/mr-pixel-kg/mpXappointment/commit/959ea69a0f59a357766fed8ee203294823746cd1))

## [0.4.12](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.4.11...v0.4.12) (2026-03-24)


### Features

* **dashboard:** add changelogs to home dashboard page ([b4e2b75](https://github.com/mr-pixel-kg/mpXappointment/commit/b4e2b75ca730b7dabefce1459c047dface10e4b0))


### Bug Fixes

* babfile bump task tailing empty line in unreleased.md ([b415d30](https://github.com/mr-pixel-kg/mpXappointment/commit/b415d307a7063632605b156f31e629862c19a83d))
* dashboard dockerfile copy changelogs ([df202a5](https://github.com/mr-pixel-kg/mpXappointment/commit/df202a5481f507219d328b15f29e57c7c0c19e54))


### Reverts

* cicd optimized ([f6e20a1](https://github.com/mr-pixel-kg/mpXappointment/commit/f6e20a10280d233d5f73add9ca523bbdf40e2591))


### Documentation

* add missing changelogs ([72506f5](https://github.com/mr-pixel-kg/mpXappointment/commit/72506f5ef47e3019f05abd4eef3c9ee70de5aec8))
* add multi lingual to changelogs ([b5d7f3a](https://github.com/mr-pixel-kg/mpXappointment/commit/b5d7f3a60d1fc0aa7779d78fdcd8dff206bdc743))
* add previous changelogs ([709a4ab](https://github.com/mr-pixel-kg/mpXappointment/commit/709a4ab98030b57d2cd785908d84ddcbc053fbe9))


### Continuous Integration

* add changelog validation and uploading on release ([95eb778](https://github.com/mr-pixel-kg/mpXappointment/commit/95eb77873c07387c1914375756a59e11fdbabd67))
* changelog linter checks git tags ([0e450e7](https://github.com/mr-pixel-kg/mpXappointment/commit/0e450e70141145a978d7f2cffdb03572ffc0219c))
* fix missing changelog sparse checkout ([77c18db](https://github.com/mr-pixel-kg/mpXappointment/commit/77c18dbd865c4c06da3c28bc639ae6400e410f39))
* fix missing checkout changelogs ([86cb5da](https://github.com/mr-pixel-kg/mpXappointment/commit/86cb5da19fbdefb2dd785a750fef512760f5cad9))
* fix permission error ([2c1642a](https://github.com/mr-pixel-kg/mpXappointment/commit/2c1642a37036c6410c3550fe53a9a3b088fba80c))
* refactor changelog linting ([bb8f91b](https://github.com/mr-pixel-kg/mpXappointment/commit/bb8f91bed48ecd14048807e585931cc40af61e45))

## [0.4.11](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.4.10...v0.4.11) (2026-03-23)


### Features

* **dashboard:** differ from custom booking instances and global ones in "open booking link" dropdown ([e3d0dd3](https://github.com/mr-pixel-kg/mpXappointment/commit/e3d0dd382dd815d23ea404b1be05cf6ba76e5bb8))


### Bug Fixes

* **booking-embed:** height calculation in preview ([9670492](https://github.com/mr-pixel-kg/mpXappointment/commit/9670492fb05e05f34f8deef5235c13ee079c6fb5))
* **booking-embed:** line height for cut off text ([cd25717](https://github.com/mr-pixel-kg/mpXappointment/commit/cd25717f0185d5de090f322390d7cbc69508e6cd))
* **booking-module:** [#672](https://github.com/mr-pixel-kg/mpXappointment/issues/672) ([0a3ccca](https://github.com/mr-pixel-kg/mpXappointment/commit/0a3cccac99ea4796a648b36fe122d53371c47044))
* **booking:** nuxt seo og image v6 api ([4227b08](https://github.com/mr-pixel-kg/mpXappointment/commit/4227b088a163db495de6c1acdd50010df399f6e9))
* **booking:** og image type issue for nuxt seo ([7c634a6](https://github.com/mr-pixel-kg/mpXappointment/commit/7c634a66cb09c16c22facf625fea0d4d9cc2407d))
* downgrade vite version ([0239860](https://github.com/mr-pixel-kg/mpXappointment/commit/02398607bf3a212df2a60781f039a7d40793d73b))
* duplicate pr ci run ([c481a18](https://github.com/mr-pixel-kg/mpXappointment/commit/c481a1834dddec06c2d0464d109a0cef67614e34))
* local checks differ from ci workflow checks ([1de698a](https://github.com/mr-pixel-kg/mpXappointment/commit/1de698a7e5a22dda7e15b1e13add86b0fddbab4d))
* lockfile ([2ef9224](https://github.com/mr-pixel-kg/mpXappointment/commit/2ef9224511971a8c0ebbfbf54341908d191783b7))
* only show global instances in embed editor ([42e77b4](https://github.com/mr-pixel-kg/mpXappointment/commit/42e77b40cc5c2881e0b6a47a1c866b571ce0458d))
* rollback vite v8 ([e0825cd](https://github.com/mr-pixel-kg/mpXappointment/commit/e0825cdd66e02bb35b8e37222a7c98fd07b0c190))


### Code Refactoring

* migrate to oxlint and remove prettier and use biome instead ([c3a289b](https://github.com/mr-pixel-kg/mpXappointment/commit/c3a289b3f8e85df592cb8af887698a80a8edc301))
* migrate to oxlint and remove prettier and use biome instead ([e6f9913](https://github.com/mr-pixel-kg/mpXappointment/commit/e6f99137032bd554b55ab661ae10ff348277daed))


### Continuous Integration

* dont auto update vite ([7b442e6](https://github.com/mr-pixel-kg/mpXappointment/commit/7b442e61d04bb0d5c63e1410983539349cf5a66c))
* refactor for efficiency ([9a4d5fe](https://github.com/mr-pixel-kg/mpXappointment/commit/9a4d5fe72ac22e65219bef16360a58bc93b23129))

## [0.4.10](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.4.9...v0.4.10) (2026-03-20)


### Features

* **booking:** add embed library feature ([b26eb39](https://github.com/mr-pixel-kg/mpXappointment/commit/b26eb39582635351a2789b659cfeeb2bf6479cbf))
* embed editor, sdk updates and api proxy ([f52d22b](https://github.com/mr-pixel-kg/mpXappointment/commit/f52d22b70b97fb28655e65130900a65900760611))
* prevent health indicator spam ([59b1ffa](https://github.com/mr-pixel-kg/mpXappointment/commit/59b1ffa62f0b048c31f912a5019fbc520630f6f7))


### Bug Fixes

* another ([bef1da8](https://github.com/mr-pixel-kg/mpXappointment/commit/bef1da8476bb7b2a0b5b3089c06025536cec4795))
* another try ([6c7c744](https://github.com/mr-pixel-kg/mpXappointment/commit/6c7c7442910115e2aa0f581a9813177902b2c8f5))
* another try to fix deps in workspace ([35adea8](https://github.com/mr-pixel-kg/mpXappointment/commit/35adea857d03378c9ace7a200c02a1686803e222))
* booking i18n deps not loading ([8d83a85](https://github.com/mr-pixel-kg/mpXappointment/commit/8d83a852530de0748fdcc02c0a51fbe7a1782ad4))
* booking i18n deps not loading ([e522968](https://github.com/mr-pixel-kg/mpXappointment/commit/e5229681ba1ed76bbd20079d59a8af258db5cb85))
* build config ([4af9977](https://github.com/mr-pixel-kg/mpXappointment/commit/4af9977ec061e1b408caf0751d337c8991f0b569))
* code snippet container width ([088db50](https://github.com/mr-pixel-kg/mpXappointment/commit/088db500b0c2cd6265ac17cb904b629daf18ec7f))
* dockerfile after workspace change for deps ([134d0ab](https://github.com/mr-pixel-kg/mpXappointment/commit/134d0abb9307f44e6a4b6c99b49bbd3b7f87e0f1))
* linting ([54da497](https://github.com/mr-pixel-kg/mpXappointment/commit/54da497503f60b4fcbc5622b874ac6f54e1b6072))
* lockfile ([365579c](https://github.com/mr-pixel-kg/mpXappointment/commit/365579cd0ae17df3a5a6f75b778c167311e7f94c))
* missing booking assets build ([91d6ec3](https://github.com/mr-pixel-kg/mpXappointment/commit/91d6ec3724a5047858d97fca0991b982629ee4a4))
* potential unexpected override bug ([938b77f](https://github.com/mr-pixel-kg/mpXappointment/commit/938b77f37ae5f5ca4e073592f6e399a56971a254))
* types in dashboard ([e61de57](https://github.com/mr-pixel-kg/mpXappointment/commit/e61de579272df8fc24e5bc83fe595332fc0c4a96))
* typing ([85d9535](https://github.com/mr-pixel-kg/mpXappointment/commit/85d95351933038cccefc55dbb7991faddb0ecc05))
* use link instead of file ([82dc627](https://github.com/mr-pixel-kg/mpXappointment/commit/82dc627ed24eb6d88f58944310b9b3ad3d94ce24))

## [0.4.9](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.4.8...v0.4.9) (2026-03-18)


### Features

* add new booking link preset feature to booking frontend ([e94ea84](https://github.com/mr-pixel-kg/mpXappointment/commit/e94ea849da0a8edd856497fd7a1db6165a0a5f58))
* add new booking link preset feature to dashboard frontend ([7be601c](https://github.com/mr-pixel-kg/mpXappointment/commit/7be601c31a58269f7dad8fff7aa5535a570699c3))
* add preset handling to booking frontend ([3f68336](https://github.com/mr-pixel-kg/mpXappointment/commit/3f68336176be9f0f3b2bb7b97d7b87bd17809872))
* **api:** booking link preset generator and used in public endpoints ([3a3f7cd](https://github.com/mr-pixel-kg/mpXappointment/commit/3a3f7cdf48d9737ef1789994474904aa0a733785))
* **dashboard:** add preset manager ([d2323ad](https://github.com/mr-pixel-kg/mpXappointment/commit/d2323ad3e88b474c61701d1b1c57ead20cbf1a6e))
* ui preferences for persistent ui states integrated ([7024bd2](https://github.com/mr-pixel-kg/mpXappointment/commit/7024bd239ffc8ea5542fd9db71d22dd06269888b))


### Bug Fixes

* **booking:** truncate for stepper too early ([52a58c0](https://github.com/mr-pixel-kg/mpXappointment/commit/52a58c0092f439233a78c338d2e5f9a94f5a40a8))
* duplicate api calls on booking presets manager open ([7230488](https://github.com/mr-pixel-kg/mpXappointment/commit/7230488a7d4d61d0a4b932a9fc61477fdf3bcb2f))
* remove stack env ([a158ad4](https://github.com/mr-pixel-kg/mpXappointment/commit/a158ad405addeb733b816beea637f5cfe86b0933))
* shadcn-vue calendar cell background bigger than active button overlay ([87eeed0](https://github.com/mr-pixel-kg/mpXappointment/commit/87eeed02c8ffcc378db520b5de7cbf614d7da3fd))
* technical labels used for custom field types ([c3e27ee](https://github.com/mr-pixel-kg/mpXappointment/commit/c3e27eeb8b09be9734987c206dab74d297c7c1b5))
* typing issues ([5b9a201](https://github.com/mr-pixel-kg/mpXappointment/commit/5b9a201a23805f95463ab40760f6f5b6abf39571))
* ui state persistence ([5cca755](https://github.com/mr-pixel-kg/mpXappointment/commit/5cca755648ac7edb40afa0841de183e176e304c9))


### Documentation

* added github issue templates ([439a946](https://github.com/mr-pixel-kg/mpXappointment/commit/439a9467fd7a6e4558302a13c14e6b9b21ea0969))
* added github issue templates in yaml ([ab915e1](https://github.com/mr-pixel-kg/mpXappointment/commit/ab915e15473dd24dff99a4db9041421c4f1c08e8))
* remove old markdown templates ([3b759da](https://github.com/mr-pixel-kg/mpXappointment/commit/3b759daea81ed27277ab15bc5cdd4083ac2b36be))

## [0.4.8](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.4.7...v0.4.8) (2026-03-17)


### Features

* add form and calendar tags in admin ([c3b2173](https://github.com/mr-pixel-kg/mpXappointment/commit/c3b21731589c600c2cc95a5e7863e118e9c766b8))
* add form and calendar tags in admin ([43ebbbc](https://github.com/mr-pixel-kg/mpXappointment/commit/43ebbbc07570191412a0c938191a61d54cfaabee))

## [0.4.7](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.4.6...v0.4.7) (2026-03-17)


### Features

* persistent ui state store and tags groups ([00462d7](https://github.com/mr-pixel-kg/mpXappointment/commit/00462d739ee9d2d989fe5be9a433e8bb2c503724))
* select tags in create form and calendar dialog ([c0b0b9d](https://github.com/mr-pixel-kg/mpXappointment/commit/c0b0b9d7c8aa40fdbebd39a51c372b36c8c41749))
* tags system for forms and calendar ([6b62b9b](https://github.com/mr-pixel-kg/mpXappointment/commit/6b62b9b3f5113158467fb19870a6cf070bbcdeea))


### Bug Fixes

* api tests for form and calendar listing with tags ([f3aa1b5](https://github.com/mr-pixel-kg/mpXappointment/commit/f3aa1b530b15d8c5e7d023e6f6ae041ad0b5012a))
* **dashboard:** type issues ([760c5f5](https://github.com/mr-pixel-kg/mpXappointment/commit/760c5f5e08b1706c5d0c7c7e232d7ef8c664ae8c))
* i18n in booking module ([af828a5](https://github.com/mr-pixel-kg/mpXappointment/commit/af828a51c9dc0a0289a24eaf0523dca908c7022d))
* mail preview server ([0596b93](https://github.com/mr-pixel-kg/mpXappointment/commit/0596b93fff1977652939fdb5bd977a52f3700b03))
* organization stats count ([aa8fb47](https://github.com/mr-pixel-kg/mpXappointment/commit/aa8fb471e266b35e67559693ec33c4a83f28d911))
* revert module change ([df241e8](https://github.com/mr-pixel-kg/mpXappointment/commit/df241e861dd98a09e96947a26c7d573002452ea4))


### Code Refactoring

* .env.example works out of the box ([3c589bc](https://github.com/mr-pixel-kg/mpXappointment/commit/3c589bc6d2f308f568f23812cb8dd4dba274b947))
* allow multible forms to be attached in calendar ([fef8b5d](https://github.com/mr-pixel-kg/mpXappointment/commit/fef8b5d3f99a57bf2390accb786d8740f62893fe))
* allow multible forms to be attached in calendar ([f94c54b](https://github.com/mr-pixel-kg/mpXappointment/commit/f94c54b3c5b87f98dc2f6b74eab2438c0025fcd5))


### Continuous Integration

* improve ci trigger on pr ([32e367e](https://github.com/mr-pixel-kg/mpXappointment/commit/32e367ed05c0bff7f99aca90ede810366e06a43f))

## [0.4.6](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.4.5...v0.4.6) (2026-03-16)


### Bug Fixes

* avatar border color stack in form and calendar cards ([f2861ad](https://github.com/mr-pixel-kg/mpXappointment/commit/f2861ad1615b034f26d37e92049e7ae396864058))
* color theme in browser mockup corners ([1dcade7](https://github.com/mr-pixel-kg/mpXappointment/commit/1dcade773d8630261bb92291e2fe8660e7b0c5a3))
* global theme inject index ([7637ae1](https://github.com/mr-pixel-kg/mpXappointment/commit/7637ae1dce89bffa16eece882533c91077bb9ac1))
* propagate mouse click attached forms list ([ca10735](https://github.com/mr-pixel-kg/mpXappointment/commit/ca10735b480b69e377fb79f4444ed69e4c208ab8))
* remove dialog footer background color ([f7939a3](https://github.com/mr-pixel-kg/mpXappointment/commit/f7939a35a438872581a7bd1fa336e86b11167d0c))
* remove duplicate border radius in calendar and form card avatar ([6574efc](https://github.com/mr-pixel-kg/mpXappointment/commit/6574efcab82ca42e3c7b6e826802442b5ebdb1e9))
* stats card trim digits after comma ([f37c2c1](https://github.com/mr-pixel-kg/mpXappointment/commit/f37c2c1d20ad8480ee6f128a36e1e13cf803a82c))


### Code Refactoring

* **dashboard:** remove form renderer ([28fe4c5](https://github.com/mr-pixel-kg/mpXappointment/commit/28fe4c570f59d3724221affa616b2ec666f42cd2))
* **dashboard:** remove form renderer ([da9c78a](https://github.com/mr-pixel-kg/mpXappointment/commit/da9c78a9388912e57950c061382ea3a307643252))
* default to favicon in browser favicon mockup ([c6afa50](https://github.com/mr-pixel-kg/mpXappointment/commit/c6afa509a729b674ba72a804b9ae15cd65af0a2d))

## [0.4.5](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.4.4...v0.4.5) (2026-03-16)


### Features

* appearance tab in settings and theme select [#631](https://github.com/mr-pixel-kg/mpXappointment/issues/631) ([ca03e7f](https://github.com/mr-pixel-kg/mpXappointment/commit/ca03e7fdb927c8450964f8e5ad9e040f8909c315))
* more linked cross reference in admin components ([ec55747](https://github.com/mr-pixel-kg/mpXappointment/commit/ec55747fe9110836e874306faa9e4a6f8068fd5b))


### Bug Fixes

* dependabot config ([51369bc](https://github.com/mr-pixel-kg/mpXappointment/commit/51369bc3d0f0518458cfb10c4f12d773e6e5ddaa))
* dependabot lockfile generation pnpm workspace ([39e7539](https://github.com/mr-pixel-kg/mpXappointment/commit/39e75391e8fcd97e8f327eef281fc08717cb8328))
* deps ([aeb5ba3](https://github.com/mr-pixel-kg/mpXappointment/commit/aeb5ba3666841607ebf0ab00d3b1a1b1b8662716))
* deps lockfile ([3ba98e6](https://github.com/mr-pixel-kg/mpXappointment/commit/3ba98e64d3c73193afdb6ed8ceb43fd865ecc55c))
* deps lockfile ([81fce3e](https://github.com/mr-pixel-kg/mpXappointment/commit/81fce3eb792e64f1baa508132347d240ca0d2dd7))
* deps lockfile ([622ab18](https://github.com/mr-pixel-kg/mpXappointment/commit/622ab18c200f4f00c683d0289746716c4b543bda))
* deps lockfile ([4d3f8f8](https://github.com/mr-pixel-kg/mpXappointment/commit/4d3f8f82ccc3c1d9a1361d9110cec59481303b57))
* revert unintended dependency downgrades and regenerate lockfile ([686188d](https://github.com/mr-pixel-kg/mpXappointment/commit/686188dec35c3ee9dd778163234159b1d60c50ee))
* theme type ([032dfeb](https://github.com/mr-pixel-kg/mpXappointment/commit/032dfeb2787120be75e8bd534bc81c6d55b94a5d))


### Code Refactoring

* dark mode support for common components ([a5c6719](https://github.com/mr-pixel-kg/mpXappointment/commit/a5c67192793c397f5efd173266637c9bab8336b5))


### Continuous Integration

* bump action-gh-release 2.6.1 ([7372709](https://github.com/mr-pixel-kg/mpXappointment/commit/73727099423ee8da04a966c4a00410dba40e70ca))
* bump action-gh-release 2.6.1 ([7b75961](https://github.com/mr-pixel-kg/mpXappointment/commit/7b759614c5dfc770fcd1b5b0c662daa137418aad))
* improve dependabot config ([3c14669](https://github.com/mr-pixel-kg/mpXappointment/commit/3c1466967dacfb70c1e49a4ab3cc002a9eb696b4))
* improve dependabot config ([f16c939](https://github.com/mr-pixel-kg/mpXappointment/commit/f16c93943c63f715f310fcebca851b999322914e))

## [0.4.4](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.4.3...v0.4.4) (2026-03-13)


### Features

* open booking link in form listing in calendar admin ([13cb808](https://github.com/mr-pixel-kg/mpXappointment/commit/13cb808ad6a63aa8cb6b6a55ca500024ee1beb93))


### Bug Fixes

* i18n peer dependency ([27e4cba](https://github.com/mr-pixel-kg/mpXappointment/commit/27e4cbaa49e01f6113d6f5a25a772d46d5226158))


### Continuous Integration

* add clean bab task ([de3d8d7](https://github.com/mr-pixel-kg/mpXappointment/commit/de3d8d7a63a8f2823420a5e8d1881ba31ee16b95))

## [0.4.3](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.4.2...v0.4.3) (2026-03-13)


### Features

* add background to feature showcase ([6f3e6c3](https://github.com/mr-pixel-kg/mpXappointment/commit/6f3e6c3dc9e47645b66d18af44bceedf17b9169d))
* add logo to auth layout title ([3ce1a8a](https://github.com/mr-pixel-kg/mpXappointment/commit/3ce1a8ad9e8a089ac2c183d179e477fa8f1f3933))
* auth page feature showcase ([e9581d1](https://github.com/mr-pixel-kg/mpXappointment/commit/e9581d1f476caa849342da61be08bfa0fe81cbd7))


### Bug Fixes

* avatar not loading in user sidebar dropdown after login ([15330d4](https://github.com/mr-pixel-kg/mpXappointment/commit/15330d4018886ef8cd31b9d7e9eab9953f6e0932))
* organization join flow bug ([a1fca84](https://github.com/mr-pixel-kg/mpXappointment/commit/a1fca846d393db56ed7de29ae7efc5ab5d640939))


### Code Refactoring

* avatar stack design improvement in form card ([2d16e0e](https://github.com/mr-pixel-kg/mpXappointment/commit/2d16e0ef5ec0ecc5623903cde428aa4f01d586d8))
* using router view instead of slot for auth view ([5b87362](https://github.com/mr-pixel-kg/mpXappointment/commit/5b873622b53692d84256c2fa0b8545319d5973e5))

## [0.4.2](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.4.1...v0.4.2) (2026-03-12)


### Code Refactoring

* npm package booking -&gt; mpxappointment-booking ([0fae93c](https://github.com/mr-pixel-kg/mpXappointment/commit/0fae93cd4b5098c846a7b1c0dbc9013e71cda674))
* storage line chart ([a36e0c9](https://github.com/mr-pixel-kg/mpXappointment/commit/a36e0c9a6c61b368e4f7f5eb6ce2a2eba87daa9f))

## [0.4.1](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.4.0...v0.4.1) (2026-03-12)


### Features

* admin storage stats ([cec67d7](https://github.com/mr-pixel-kg/mpXappointment/commit/cec67d746a3e2e68c8c9effbe7497af6e639dc3f))


### Bug Fixes

* avatar stack consistent border radius ([ffa6dc3](https://github.com/mr-pixel-kg/mpXappointment/commit/ffa6dc303d03208d640477573126b90bf2d0aa11))
* **dashboard:** font inconsistencies in admin components ([5cbb2fd](https://github.com/mr-pixel-kg/mpXappointment/commit/5cbb2fdb2b27cc526648754e826ba27574b2930d))


### Continuous Integration

* add booking preview as workflow ([8064db6](https://github.com/mr-pixel-kg/mpXappointment/commit/8064db697af4432c0991031fd1d3d8737572a2f3))
* booking preview improvements ([451f924](https://github.com/mr-pixel-kg/mpXappointment/commit/451f92456d7e7597165e9155735b5d003b109301))
* refactor docker images and workflows cache ([4675c30](https://github.com/mr-pixel-kg/mpXappointment/commit/4675c300998535d2b8e880c191e1c6b04c09a271))

## [0.4.0](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.25...v0.4.0) (2026-03-11)


### Bug Fixes

* organization delete wrong id field ([3c743be](https://github.com/mr-pixel-kg/mpXappointment/commit/3c743bed82bd583efddf87f32a2978688bf6d853))


### Documentation

* dynamic version shield in readme ([c8d46c1](https://github.com/mr-pixel-kg/mpXappointment/commit/c8d46c1bf0d00379ac02e1c88f85e98d1bcdecc1))

## [0.3.25](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.24...v0.3.25) (2026-03-11)


### Bug Fixes

* booking deployment id awareness ([868fbf1](https://github.com/mr-pixel-kg/mpXappointment/commit/868fbf1033e59d09bf02a87443fb3dce903af26f))

## [0.3.24](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.23...v0.3.24) (2026-03-11)


### Bug Fixes

* playwright in booking preview ([ec27927](https://github.com/mr-pixel-kg/mpXappointment/commit/ec27927ea6450205f16192aa4110f3226598e42f))


### Code Refactoring

* remove redundant lock icon on calendar and form cards when disabled ([bd4d930](https://github.com/mr-pixel-kg/mpXappointment/commit/bd4d93078022949eea78d0c71f1eced6e4f3ed9e))


### Continuous Integration

* bump versions ([b0e4df9](https://github.com/mr-pixel-kg/mpXappointment/commit/b0e4df95218333bea0dba40f936d6a08dbd545e2))

## [0.3.23](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.22...v0.3.23) (2026-03-11)


### Features

* refactor registry main consumer ([44a6736](https://github.com/mr-pixel-kg/mpXappointment/commit/44a67361405eb42a2e1071f73b73a9c468ffdcd4))
* refactor registry main consumer ([71b4c91](https://github.com/mr-pixel-kg/mpXappointment/commit/71b4c91bced447500a3c1e4a2d328178fe03e736))


### Bug Fixes

* add missing migration ([b379cd4](https://github.com/mr-pixel-kg/mpXappointment/commit/b379cd4d3fb735cdf39733797bd0c821636cb451))
* **api:** admin user update dto only included role field ([1e28bea](https://github.com/mr-pixel-kg/mpXappointment/commit/1e28beadbd18ddfd978eed26ce03d2f13534084f))


### Documentation

* add booking instance registry to readme key features ([6335533](https://github.com/mr-pixel-kg/mpXappointment/commit/633553361aefb157fb50f8636f51cc6a23ff6a17))
* add booking registry to architecture ([e1ed32b](https://github.com/mr-pixel-kg/mpXappointment/commit/e1ed32ba5386d9ef28b0a6ec983cb7a45847918c))


### Code Refactoring

* ci for pnpm workspace and dockerfiles ([fb384af](https://github.com/mr-pixel-kg/mpXappointment/commit/fb384af75e5ef24367ae271aadb43bee9baad4ea))
* ci for pnpm workspace and dockerfiles ([eac4065](https://github.com/mr-pixel-kg/mpXappointment/commit/eac406574de8df4ad8ce46f4c0117383c5ea83f9))


### Continuous Integration

* bump versions ([772a127](https://github.com/mr-pixel-kg/mpXappointment/commit/772a1275e872f0a28b8927cfa272944dcda6d908))

## [0.3.22](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.21...v0.3.22) (2026-03-10)


### Features

* add registry endpoints to dashboard and composable ([2b56994](https://github.com/mr-pixel-kg/mpXappointment/commit/2b569942eccd7c86338e8b5dbebc693e5c46034e))
* booking registry in api and booking package ([bb07861](https://github.com/mr-pixel-kg/mpXappointment/commit/bb078619e0136134047acc49b959e9bf82fa8a25))
* dashboard booking instance select in calendar form manager ([b1cbd30](https://github.com/mr-pixel-kg/mpXappointment/commit/b1cbd30254079bc9cbab74bd2b2aa7e9b1afbf87))
* **dashboard:** add booking registry management to admin ([b56e7b6](https://github.com/mr-pixel-kg/mpXappointment/commit/b56e7b6c55d03ea5f67196d70e283e54dd6c6a1b))
* split version into instance version and module package version ([54fdd30](https://github.com/mr-pixel-kg/mpXappointment/commit/54fdd30d0d67a4a413abeb38aa65cf055fc730e6))


### Bug Fixes

* docker compose env mappings ([fdfd05a](https://github.com/mr-pixel-kg/mpXappointment/commit/fdfd05a4e8fc070fbb7d2f55dae1b3469559c13e))
* no orgslug when custom instance ([45a07c3](https://github.com/mr-pixel-kg/mpXappointment/commit/45a07c37cee026e17851387b202bcd3242a9b0ae))


### Code Refactoring

* improved babfiles via new parallel feature of bab ([90b079a](https://github.com/mr-pixel-kg/mpXappointment/commit/90b079aee682343e9b9200f2b6e7dfb488b294af))
* improved lefthook and babfile config ([91bcc73](https://github.com/mr-pixel-kg/mpXappointment/commit/91bcc73c9f137da5b9bbb76d4abb368cc94e52c5))

## [0.3.21](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.20...v0.3.21) (2026-03-06)


### Features

* append site-name to page title in booking seo ([21c88bf](https://github.com/mr-pixel-kg/mpXappointment/commit/21c88bf41aec04155cb04491e9db242874f0ffbc))

## [0.3.20](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.19...v0.3.20) (2026-03-06)


### Bug Fixes

* **booking:** missing package.json export ([269bcf2](https://github.com/mr-pixel-kg/mpXappointment/commit/269bcf298fa2b983f4a9a61b8b0729f4c819a72d))
* pnpx cant find sub deps ([483b3e8](https://github.com/mr-pixel-kg/mpXappointment/commit/483b3e8281c1c61da87b39b94ec8a233b1480587))

## [0.3.19](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.18...v0.3.19) (2026-03-06)


### Bug Fixes

* pnpx cant find sub deps ([b5621c1](https://github.com/mr-pixel-kg/mpXappointment/commit/b5621c199a9b2e65e9f205b213a18e2b0a0c5d37))


### Code Refactoring

* preview image built in module ([a2b2678](https://github.com/mr-pixel-kg/mpXappointment/commit/a2b2678c9a16676f4b245da6b748b73b0d5d2fe1))

## [0.3.18](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.17...v0.3.18) (2026-03-06)


### Code Refactoring

* booking preview generation ([928acef](https://github.com/mr-pixel-kg/mpXappointment/commit/928acef769fd2c7d4fcfcda97b8c821abc9f301b))
* **booking:** preview page toggle envs and options ([bf82006](https://github.com/mr-pixel-kg/mpXappointment/commit/bf82006854727a644a8bd9eca163177ffb3bee5c))


### Continuous Integration

* npx to pnpm ([80b7e2c](https://github.com/mr-pixel-kg/mpXappointment/commit/80b7e2c53c24901e6748df9d1827634fd909ada5))
* performance improvements for preview ([3ce55df](https://github.com/mr-pixel-kg/mpXappointment/commit/3ce55df88b7cc277a98ab2ed55f705d1b851de0e))
* remove dev suffix noise ([89c841e](https://github.com/mr-pixel-kg/mpXappointment/commit/89c841e3ca0712bb56728939a4885c9e4e4d7f7b))

## [0.3.17](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.16...v0.3.17) (2026-03-05)


### Features

* preview image of booking ([c37c2a3](https://github.com/mr-pixel-kg/mpXappointment/commit/c37c2a386bbcae41a7077e699706ebf72bf81955))

## [0.3.16](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.15...v0.3.16) (2026-03-04)


### Bug Fixes

* naming of main booking package ([260679b](https://github.com/mr-pixel-kg/mpXappointment/commit/260679bd55fe0426778105f9f22210d060821558))


### Code Refactoring

* booking module internals ([5ad0eb5](https://github.com/mr-pixel-kg/mpXappointment/commit/5ad0eb581405c25ec20cdf89031a3c64deac7f6d))
* booking module package api's ([a553dfa](https://github.com/mr-pixel-kg/mpXappointment/commit/a553dfaaf29814c8540e4906a0190026b2efbea0))

## [0.3.15](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.14...v0.3.15) (2026-03-04)


### Code Refactoring

* rename utils, update imports & add redirect middleware ([8bcea90](https://github.com/mr-pixel-kg/mpXappointment/commit/8bcea90fc5f9666defc33ebd9ecc02c6b8540f51))

## [0.3.14](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.13...v0.3.14) (2026-03-04)


### Features

* unified core and theme nuxt module into a single module and pac… ([6e6814a](https://github.com/mr-pixel-kg/mpXappointment/commit/6e6814af7db9407f63a1559a21b486694a11e586))
* unified core and theme nuxt module into a single module and package ([2c86ae8](https://github.com/mr-pixel-kg/mpXappointment/commit/2c86ae8f1131e0860862f4ba42d2d372d1905aeb))


### Bug Fixes

* cn missing, workflow change ([17615be](https://github.com/mr-pixel-kg/mpXappointment/commit/17615beead8786f2cfaa6af5706e9785de781ce5))

## [0.3.13](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.12...v0.3.13) (2026-03-03)


### Features

* add help link and documentation url in user nav ([acae63c](https://github.com/mr-pixel-kg/mpXappointment/commit/acae63c3abec10194199b6b8c44021d98433ee32))
* add theme and core package for theme sdk ([0846991](https://github.com/mr-pixel-kg/mpXappointment/commit/0846991775e185c8a69a7d5e9d1c3bfb7e5fa924))
* add theme and core package for theme sdk ([fd36de2](https://github.com/mr-pixel-kg/mpXappointment/commit/fd36de2ca8060c208f74b3e757aa818ce2f1efe9))
* **booking:** version badge ([d463162](https://github.com/mr-pixel-kg/mpXappointment/commit/d463162ab705a67d94ee642c2481bd475ed33511))


### Code Refactoring

* **plugins:** plugin typings, health checks, and dtos ([12e2ee3](https://github.com/mr-pixel-kg/mpXappointment/commit/12e2ee35acf7aada271985b3b9930f2c36a052ab))
* **plugins:** plugin typings, health checks, and dtos ([b3de636](https://github.com/mr-pixel-kg/mpXappointment/commit/b3de636d0e36c10103f0bac9be9d5748dde2bd8e))

## [0.3.12](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.11...v0.3.12) (2026-02-27)


### Features

* add mermaid-diagram hash deep-linking and favicon ([469d20f](https://github.com/mr-pixel-kg/mpXappointment/commit/469d20f708032f1676ea4d923700e48700e40ff1))
* **docs:** git head short hash for versioning when deploy ([1b435a3](https://github.com/mr-pixel-kg/mpXappointment/commit/1b435a3a442db850ce1fc340913135a3cd98e22e))


### Bug Fixes

* **docs:** add git for vitepress build ([160c965](https://github.com/mr-pixel-kg/mpXappointment/commit/160c9658663e0e0887e7bad795ee3476864e7c06))
* **docs:** add git for vitepress build ([1e2b0ae](https://github.com/mr-pixel-kg/mpXappointment/commit/1e2b0aeea549cac1eb293d0bfe537b7f1d1e330b))
* **docs:** diagram zoom ([419267f](https://github.com/mr-pixel-kg/mpXappointment/commit/419267fdaf7c2002fd5b164530b6bf79ef7b8b20))
* **docs:** diagram zoom ([870c81c](https://github.com/mr-pixel-kg/mpXappointment/commit/870c81cfedc5daf1a0d95708166e81ac3c18751e))
* **docs:** pass git hash as build arg for vitepress ([d0cc82c](https://github.com/mr-pixel-kg/mpXappointment/commit/d0cc82c8693f03e6c4597114d8d80a9e639a378a))
* **docs:** pass git hash as build arg for vitepress ([ede037a](https://github.com/mr-pixel-kg/mpXappointment/commit/ede037a25405327be27fa5866862bfe3d88c395d))
* **docs:** use short git hash ([1ce2668](https://github.com/mr-pixel-kg/mpXappointment/commit/1ce2668e06c7f9a6d9db57618bd03080dee8cfb4))
* **docs:** use short git hash ([b1419de](https://github.com/mr-pixel-kg/mpXappointment/commit/b1419dea1254692e0a8662be7e1138a8cbf1527d))
* format of mermaid zoom ([9795c06](https://github.com/mr-pixel-kg/mpXappointment/commit/9795c066ff05166df069367acf35125c2a670647))
* missing lefthook validation of docs ([722e654](https://github.com/mr-pixel-kg/mpXappointment/commit/722e654e807386aa77cdde33e7c303eb56884e1c))
* stable logout flow ([84a345e](https://github.com/mr-pixel-kg/mpXappointment/commit/84a345e490bd11fd2edc408e12c042faff6dcfc0))


### Code Refactoring

* **ci:** consistent naming ([f33666c](https://github.com/mr-pixel-kg/mpXappointment/commit/f33666cb13b3462c2a7af5c78a280d22b6c9062a))
* **ci:** consistent naming ([4bea006](https://github.com/mr-pixel-kg/mpXappointment/commit/4bea00610676945055ad8bcaa2c64a258bf57868))
* **ci:** consistent naming ([1776f51](https://github.com/mr-pixel-kg/mpXappointment/commit/1776f516eee991712e0726696a66a027f8a85356))
* **ci:** separate staging from ci workflow ([c3130b7](https://github.com/mr-pixel-kg/mpXappointment/commit/c3130b731e8fc83e28fe44bd40fd97b9e8d0b669))
* **ci:** separate staging from ci workflow ([0ef6a98](https://github.com/mr-pixel-kg/mpXappointment/commit/0ef6a983f3cebdc6c4d577c4e621cb948c8a4de2))
* docker performance and ci ([194ec7e](https://github.com/mr-pixel-kg/mpXappointment/commit/194ec7e50e4f29b390b8a6c65de94397f9448001))
* docker performance and ci ([c0355e5](https://github.com/mr-pixel-kg/mpXappointment/commit/c0355e5a24409e2ad9c3e607e1cd955dc59aff22))
* docker performance and ci ([2b59f06](https://github.com/mr-pixel-kg/mpXappointment/commit/2b59f06d748cd74e2a90ad6d189e45513d508644))


### Continuous Integration

* **docs:** add workflow_dispatch trigger ([de18421](https://github.com/mr-pixel-kg/mpXappointment/commit/de18421ab58a7853a23c5f665a447dedf9c96ac4))
* **docs:** add workflow_dispatch trigger ([ef04e0a](https://github.com/mr-pixel-kg/mpXappointment/commit/ef04e0aafa0ebc79712427b3655201bb25dd420d))
* make staging workflow callable and invoke from ci ([50bdb2e](https://github.com/mr-pixel-kg/mpXappointment/commit/50bdb2ebd466cb6b745b13663ae38a1d36dfdd78))

## [0.3.11](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.10...v0.3.11) (2026-02-26)


### Features

* add docs and vitepress setup ([781d793](https://github.com/mr-pixel-kg/mpXappointment/commit/781d793ca7e8916039d72a43f5cd27c52f478741))
* add preview gif to readme ([44062f4](https://github.com/mr-pixel-kg/mpXappointment/commit/44062f44dda9519a55481525dd0107daf9972a4b))
* add two-factor authentication support ([1dfdc95](https://github.com/mr-pixel-kg/mpXappointment/commit/1dfdc95dcbe658406ca456d70a08d9b681441743))
* add two-factor authentication support ([ef66c02](https://github.com/mr-pixel-kg/mpXappointment/commit/ef66c02310be6b89643c42aed16ba299d58f251c))
* add vitepress docs site and ci integration ([f982e23](https://github.com/mr-pixel-kg/mpXappointment/commit/f982e231bf5a65a5f6ccbf9efb8526e60f803d49))
* clean path in url ([8022950](https://github.com/mr-pixel-kg/mpXappointment/commit/8022950f8bb3dcc280e52987392c9ed738fb6160))


### Bug Fixes

* /index to / ([e0c7d87](https://github.com/mr-pixel-kg/mpXappointment/commit/e0c7d879ec713cc14c8bce140920812570f17757))
* add missing env mapping in docker compose ([36b81ab](https://github.com/mr-pixel-kg/mpXappointment/commit/36b81abee6279ae7ef80ecb88d8a5338f92d6ffe))
* **dashboard:** more robust logout flow ([45f4af9](https://github.com/mr-pixel-kg/mpXappointment/commit/45f4af9d7e34cc16777a464c46fe168968b391ce))
* nginx config for vitepress deploy ([ae48f7d](https://github.com/mr-pixel-kg/mpXappointment/commit/ae48f7da0cc697029a883d9e3897ae5435873366))
* remove force non parallel ([a8c9194](https://github.com/mr-pixel-kg/mpXappointment/commit/a8c91943f7bd030466f2d6d35cca8e930dc45f55))
* robust logout flow ([c3e114f](https://github.com/mr-pixel-kg/mpXappointment/commit/c3e114f4ecdeb287fd69fc56d3ad2ba75ac2f911))


### Documentation

* add readme ([159e8e0](https://github.com/mr-pixel-kg/mpXappointment/commit/159e8e08b6ddb8d9275df331afe3699cf46f3bc9))
* main page developer docs ([038bc8f](https://github.com/mr-pixel-kg/mpXappointment/commit/038bc8f8b364406c95ad10ccc1c53b913d6b481f))


### Code Refactoring

* plugin discovery, lifecycle & context ([745ef40](https://github.com/mr-pixel-kg/mpXappointment/commit/745ef403ddb2354e36be0599e80e5748139a2a97))
* plugin infra: use plugin invoke service ([8fc1957](https://github.com/mr-pixel-kg/mpXappointment/commit/8fc1957e378c63374fd8edb6b17e6d4f2839670f))


### Continuous Integration

* improved caching ([09aa836](https://github.com/mr-pixel-kg/mpXappointment/commit/09aa836f273ac51f6bc53e524a1c2ab4affb52a7))
* split ci and staging deploy ([ff8de24](https://github.com/mr-pixel-kg/mpXappointment/commit/ff8de24a07e065b404c990c97d118a75a7109a6f))

## [0.3.10](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.9...v0.3.10) (2026-02-24)


### Features

* attach ics file on appointment creation in mail ([5d04bb8](https://github.com/mr-pixel-kg/mpXappointment/commit/5d04bb86596a2a2563f86e8a373dd36726b4b1a5))
* attach ics file on appointment creation in mail ([1289622](https://github.com/mr-pixel-kg/mpXappointment/commit/12896226511c21c09145bc721e71b0a1549d991b))


### Bug Fixes

* linting and tests ([ac9edd0](https://github.com/mr-pixel-kg/mpXappointment/commit/ac9edd097b84b1710e690698933273ece2c312c3))


### Code Refactoring

* moved folders and fix path ([480dea3](https://github.com/mr-pixel-kg/mpXappointment/commit/480dea36da29164a90d5f7209affd8558681552d))

## [0.3.9](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.8...v0.3.9) (2026-02-24)


### Features

* add booking form system ([b8deeb7](https://github.com/mr-pixel-kg/mpXappointment/commit/b8deeb74ea5c64d5b8217fd7375b3fc3e3a5f785))
* add booking nuxt project and shadcn-vue ([d4a61eb](https://github.com/mr-pixel-kg/mpXappointment/commit/d4a61ebe9d164e54f3b30162ce405a5d3ba8ca1d))
* add browser-title, favicon and stepper config to form ([18b155e](https://github.com/mr-pixel-kg/mpXappointment/commit/18b155e250c9408dcc0378b5b5cdf98d3e873cb6))
* add envs for booking ([1bca1a4](https://github.com/mr-pixel-kg/mpXappointment/commit/1bca1a4ff202e6d78f370dda9ae3a24fc126a8cf))
* add use-formatters and update pages/types ([0b13ee1](https://github.com/mr-pixel-kg/mpXappointment/commit/0b13ee133ede1baf0f03fa825464f3e0ff5dd96d))
* browser tab mockup in form favicon upload card ([8bbb2bc](https://github.com/mr-pixel-kg/mpXappointment/commit/8bbb2bc8ed8a5490201192a4893e4278a8937104))
* og image styling improvements ([a8b6cc2](https://github.com/mr-pixel-kg/mpXappointment/commit/a8b6cc2fe83ce1df8f1d9e2eb98c2ad22df48e9d))
* seo improvements and og image ([d85bfaa](https://github.com/mr-pixel-kg/mpXappointment/commit/d85bfaaff2745d36f65106a43d6b833d9d168a88))


### Bug Fixes

* deps for ci ([fca0791](https://github.com/mr-pixel-kg/mpXappointment/commit/fca0791fd4d86820012a826ae3274746eb4faca0))
* missing sharp dependency ([daab081](https://github.com/mr-pixel-kg/mpXappointment/commit/daab081f79221184a0794ee014725d3a30a365a8))
* types in nuxt booking ([706f8bb](https://github.com/mr-pixel-kg/mpXappointment/commit/706f8bbcfdd261b06b3a4e7c17b51039026939f5))


### Code Refactoring

* **booking:** improved code quallity ([a06ca14](https://github.com/mr-pixel-kg/mpXappointment/commit/a06ca149fea1b3c3077e72706eb999fa00b6b30f))
* **booking:** replace default favicon ([3cad63a](https://github.com/mr-pixel-kg/mpXappointment/commit/3cad63a9102b81189691737b97cdf116824bae0a))
* improved add plugin dialog component ([2fe69c0](https://github.com/mr-pixel-kg/mpXappointment/commit/2fe69c06c45a25ae1e948b7982e43249bf7911b1))
* improved seo ([c74c881](https://github.com/mr-pixel-kg/mpXappointment/commit/c74c881acb4fedc2c14f83c407bda13da110c5b3))
* remove old booking system from dashboard frontend ([d878d28](https://github.com/mr-pixel-kg/mpXappointment/commit/d878d28117116114801fc9fcc69d52b96050fc4e))


### Continuous Integration

* add booking image ([c56424c](https://github.com/mr-pixel-kg/mpXappointment/commit/c56424c33b462831ef2901892c6c54133b7bc6b1))
* add deps task in babfile ([300af7f](https://github.com/mr-pixel-kg/mpXappointment/commit/300af7f06d3be83430e29bcb550bf92f36c1409c))

## [0.3.8](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.7...v0.3.8) (2026-02-23)


### Features

* add trusted device support and login flow ([73c9ff7](https://github.com/mr-pixel-kg/mpXappointment/commit/73c9ff791d4d64c8db79d8501ae91acdbb350981))
* add trusted device support and login flow ([176ae13](https://github.com/mr-pixel-kg/mpXappointment/commit/176ae138c21c19979e4155dc5964dff782acf375))
* **api:** root public version endpoint ([142e7e8](https://github.com/mr-pixel-kg/mpXappointment/commit/142e7e86d6c58df509faf766472c7c4ae00ea88f))
* bulk import/export feature ([fd1876b](https://github.com/mr-pixel-kg/mpXappointment/commit/fd1876bcea22268145bf874375073a2070df0388))


### Bug Fixes

* disable i18n watch and type generation in prod ([0297942](https://github.com/mr-pixel-kg/mpXappointment/commit/0297942889f9001a67451cf16abb0ea2f0ecd6cf))
* eslint react version ([4038289](https://github.com/mr-pixel-kg/mpXappointment/commit/4038289b9b02ae5314a4f39cacae25d01156569d))
* race condition verify user ([f3a31f8](https://github.com/mr-pixel-kg/mpXappointment/commit/f3a31f8f619f8bc2e14fb876d46981786b324625))
* **web:** typing ([c582b2a](https://github.com/mr-pixel-kg/mpXappointment/commit/c582b2a5d4983ce3444afe26ba88d09388bc760c))


### Code Refactoring

* **web:** more robust jwt auth ([75dcc50](https://github.com/mr-pixel-kg/mpXappointment/commit/75dcc50e7721671b71e82ab6221405be602a6f11))


### Tests

* implemented tests for bulk module ([c816c16](https://github.com/mr-pixel-kg/mpXappointment/commit/c816c167f5511ac84eaf888b49c1b8ee9e84a746))


### Continuous Integration

* add deploy validation polling ([5c63bbf](https://github.com/mr-pixel-kg/mpXappointment/commit/5c63bbfbd8985fee2b0f9040dfdaab6447dff504))
* add version override ([6a28ecf](https://github.com/mr-pixel-kg/mpXappointment/commit/6a28ecf92c18ad2a7a74b58367fc08bf06cf2b5f))
* expected version ([b81a400](https://github.com/mr-pixel-kg/mpXappointment/commit/b81a4004a700f90ac3855269f19e64161092e106))
* fix not propagated fail in github workflow ([0f7e176](https://github.com/mr-pixel-kg/mpXappointment/commit/0f7e1761e7954fda3a30e134d6954b28d45f3158))
* fix permissions for deploy action ([84970ae](https://github.com/mr-pixel-kg/mpXappointment/commit/84970ae5fc4be4045a1d9140d79db1f8a42d92e1))
* fix wrong assignes in dependabot ([63bc2eb](https://github.com/mr-pixel-kg/mpXappointment/commit/63bc2ebaf1cc8d40bad2a6c7088f9ee237958931))
* improved dependabot config ([25f77c1](https://github.com/mr-pixel-kg/mpXappointment/commit/25f77c1873a9b294b4f4d6ee159c0794ef830497))
* performance ([931ff3b](https://github.com/mr-pixel-kg/mpXappointment/commit/931ff3b520ec57ee9a06ed3c5a867842429f095f))
* refactor to a more clean modular approach ([ef73656](https://github.com/mr-pixel-kg/mpXappointment/commit/ef7365632f8e03792d7576cd6fe319ec93a1533a))
* run ci on all branches ([6954ae5](https://github.com/mr-pixel-kg/mpXappointment/commit/6954ae591e5d8352f6efe4a9aacd8d53aa0534ed))

## [0.3.7](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.6...v0.3.7) (2026-02-18)


### Features

* **microsoft-plugin:** language setting ([bb4496e](https://github.com/mr-pixel-kg/mpXappointment/commit/bb4496e5b8904f1767e0ee5a444f1754359dd728))


### Bug Fixes

* overflow of select dropdown of template field ([6fbc4b5](https://github.com/mr-pixel-kg/mpXappointment/commit/6fbc4b56251ab2674b121dffcfffb454d3d6ba79))


### Code Refactoring

* smaller detect timezone button text for layout fix ([673a10b](https://github.com/mr-pixel-kg/mpXappointment/commit/673a10b046e3a1ebb2f0e24c793fed90f489b20a))

## [0.3.6](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.5...v0.3.6) (2026-02-18)


### Features

* add Discord webhook plugin and fix plugin quota behaviour ([0e920db](https://github.com/mr-pixel-kg/mpXappointment/commit/0e920db4826a81a5fb04b0bc4c1b2674381b18de))
* new discord plugin ([4dde3ac](https://github.com/mr-pixel-kg/mpXappointment/commit/4dde3ac70571e35a9e8bb812cc208652616bfbeb))
* using actual plugin icon in admin plugin manager ([b2f64a2](https://github.com/mr-pixel-kg/mpXappointment/commit/b2f64a23c69ac2f7075b8a0095dcbe00ff421938))


### Bug Fixes

* plugin quota behaviour ([cef4b49](https://github.com/mr-pixel-kg/mpXappointment/commit/cef4b49d7308e8e0b716e9d5b0aa736e2f8449a5))

## [0.3.5](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.4...v0.3.5) (2026-02-17)


### Features

* **config:** add api_base_url env var and copy plugin assets on build ([f3caffd](https://github.com/mr-pixel-kg/mpXappointment/commit/f3caffd6ed8dc77913363a8bdddb93c2e685220c))
* **microsoft-calendar:** add teams meetings, reminders, templates, and i18n ([4b80fde](https://github.com/mr-pixel-kg/mpXappointment/commit/4b80fde1be369fc597506d4d9a5f5c73c9c1a899))
* **plugins:** add i18n support, config validation, and icon serving ([ad8392f](https://github.com/mr-pixel-kg/mpXappointment/commit/ad8392f2f2b73bd2179457e20ec78bbb7dfcda24))
* **plugins:** propagate i18n lang to services and return installation count ([ef2632f](https://github.com/mr-pixel-kg/mpXappointment/commit/ef2632f04a5aa3b6ad71360acbea79bb23e220d8))
* **web:** add 7 new plugin config field types ([1b5f338](https://github.com/mr-pixel-kg/mpXappointment/commit/1b5f33890a8a195a1bcfaf432fd9efc78f50dbeb))
* **web:** overhaul config dialog with sidebar groups and reset ([6b2c0fb](https://github.com/mr-pixel-kg/mpXappointment/commit/6b2c0fbc40a9179c706a95dd7567e2754c55ae90))
* **web:** redesign plugin list as compact rows with detail dialog ([38f32eb](https://github.com/mr-pixel-kg/mpXappointment/commit/38f32ebef323209d49f5256e81dffc5959baf6ae))
* **web:** update plugin types, add i18n request header, and fix composable ([ea48d2b](https://github.com/mr-pixel-kg/mpXappointment/commit/ea48d2b0b9ba554da3a67b38d9bf70afb90e9f21))
* **web:** wire plugin toggle to manager views and add i18n keys ([cb33000](https://github.com/mr-pixel-kg/mpXappointment/commit/cb33000c2fbd78455c56be25e09f5e3e11b5d178))


### Bug Fixes

* **api:** form membership field is null always ([a00c39e](https://github.com/mr-pixel-kg/mpXappointment/commit/a00c39e320928937c73439e804d990c6ecc0626a))
* use icon url directly from api without using web url env ([72fb04a](https://github.com/mr-pixel-kg/mpXappointment/commit/72fb04a64ea8d70f8da73feb409655e520848421))


### Code Refactoring

* better plugin groups and better plugin configs ([ef08177](https://github.com/mr-pixel-kg/mpXappointment/commit/ef08177ec868285a484974d36965031edcfd880a))
* **plugins:** replace toggle pattern with explicit install/uninstall lifecycle ([2d2eedc](https://github.com/mr-pixel-kg/mpXappointment/commit/2d2eedcc6f1635bf1aa3788aa35d070b044e7796))
* **quota:** rename isenabled to isprovisioned on plugin quota entity ([0fe9b2b](https://github.com/mr-pixel-kg/mpXappointment/commit/0fe9b2ba020719ae9c0a70dedb30d17250d0869d))
* remove static manifest ([1140e79](https://github.com/mr-pixel-kg/mpXappointment/commit/1140e79688780652dbcfed55651003a2824e2ade))
* **web:** migrate existing config fields to field component pattern ([c9ee5de](https://github.com/mr-pixel-kg/mpXappointment/commit/c9ee5deb12699ee0987f7cb3432868238f0c2df3))

## [0.3.4](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.3...v0.3.4) (2026-02-17)


### Features

* add admin avatar endpoints and membershipid to user response ([ca4f9cb](https://github.com/mr-pixel-kg/mpXappointment/commit/ca4f9cb9f6e83339b3e081e6ac51457e27bb0169))
* add admin calendar management components ([692c26e](https://github.com/mr-pixel-kg/mpXappointment/commit/692c26e83303720cf2e05d8e8c65f2f36b03f7b6))
* add admin composables and breadcrumb store ([6d9e58d](https://github.com/mr-pixel-kg/mpXappointment/commit/6d9e58df0a0fc20d1510a16353fa245228a41766))
* add admin form management components ([0e8b65a](https://github.com/mr-pixel-kg/mpXappointment/commit/0e8b65af83863638474c9e2b5993a19097613f4d))
* add admin global calendars listing endpoint ([56c89e7](https://github.com/mr-pixel-kg/mpXappointment/commit/56c89e7b20a8f4457aebb2d3f86b419b464f8d70))
* add admin global forms listing endpoint ([32cc5d8](https://github.com/mr-pixel-kg/mpXappointment/commit/32cc5d8c2061e199dbd5b96df72230680c7b7962))
* add admin views and routing for calendars and forms ([b7dffa0](https://github.com/mr-pixel-kg/mpXappointment/commit/b7dffa029ce7a905a4dda3c89646392aacd59a55))
* add color to form ([09a4759](https://github.com/mr-pixel-kg/mpXappointment/commit/09a4759f73f9bb966784766bf85dbc3c15ef55f7))
* add direct member addition endpoint for admins ([94969de](https://github.com/mr-pixel-kg/mpXappointment/commit/94969de9d034ad85f110699c6c72c9bb3008857d))
* add filtering support to audit event types endpoint ([a35e3d3](https://github.com/mr-pixel-kg/mpXappointment/commit/a35e3d319bf11821658c4895506b2f50ed6503f6))
* add frontend types and api clients for admin endpoints ([329a878](https://github.com/mr-pixel-kg/mpXappointment/commit/329a878281f9b9163dfadd59c9eb02177a0c9097))
* add global calendar/form read permissions and relax slug min length ([eb747c0](https://github.com/mr-pixel-kg/mpXappointment/commit/eb747c04f6e59a2f7b03eb0e3e4d592a0b576a83))
* add i18n translations for admin dashboard features ([3aa94c8](https://github.com/mr-pixel-kg/mpXappointment/commit/3aa94c8875451b3c678d8ad28f622916d05add43))
* add organization management components and dialogs ([8d04309](https://github.com/mr-pixel-kg/mpXappointment/commit/8d04309d025f3dff46ffb77d24baaafb71ea014e))
* add user edit dialog and enhance user admin cards ([9153206](https://github.com/mr-pixel-kg/mpXappointment/commit/9153206cb483b122188b8d705200c57559d58f38))
* allow admins to revoke other users sessions ([191b268](https://github.com/mr-pixel-kg/mpXappointment/commit/191b268c8e1b10bd33ceb2c9eb5f4dbc1aff9405))
* enhance audit table with calendar, form and event type filters ([8a832b4](https://github.com/mr-pixel-kg/mpXappointment/commit/8a832b4c388d8cdeae90acfd5b783d5f39ba7125))
* support future relative time formatting and layout updates ([2d8d4b8](https://github.com/mr-pixel-kg/mpXappointment/commit/2d8d4b8fb8507700f043f9224370f83c0b323fff))
* update calendar and form settings for slug validation ([a11d17d](https://github.com/mr-pixel-kg/mpXappointment/commit/a11d17d6667fa55e25fc1fd79f4c66d870b11b44))


### Code Refactoring

* forms skeleton loading ([d5c5f0f](https://github.com/mr-pixel-kg/mpXappointment/commit/d5c5f0fd45f08da619764ea2978a13476497f50c))
* unified status endpoints to /status instead of 4 seperate calls ([6a238bf](https://github.com/mr-pixel-kg/mpXappointment/commit/6a238bf18d355c25b7cdbe9b986d03a109d53789))

## [0.3.3](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.2...v0.3.3) (2026-02-16)


### Features

* better listing in organization calendars list ([90f5508](https://github.com/mr-pixel-kg/mpXappointment/commit/90f5508b24960ab00ff8029fd7c075b9517de74c))


### Bug Fixes

* missing calendar avatar in booking ([d373d33](https://github.com/mr-pixel-kg/mpXappointment/commit/d373d33cc466840d5f3943db31e431f58ca590b0))
* start week at monday ([9df29ea](https://github.com/mr-pixel-kg/mpXappointment/commit/9df29eaa899c1fa61b546bdd5eda9bbf1dcd1381))


### Tests

* mail test update to german tests ([93c6fdf](https://github.com/mr-pixel-kg/mpXappointment/commit/93c6fdf68d20197f8fec0037cae94f11b97a6849))

## [0.3.2](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.1...v0.3.2) (2026-02-16)


### Code Refactoring

* improved style of appointments manager ([cc97207](https://github.com/mr-pixel-kg/mpXappointment/commit/cc97207be267e75485ad80403553c5e224d2fb6a))
* remove redundant today button ([fbed97c](https://github.com/mr-pixel-kg/mpXappointment/commit/fbed97c6e86a4a0d66e09279d375ca999ae59bda))

## [0.3.1](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.3.0...v0.3.1) (2026-02-16)


### Features

* plugin storage system ([f842967](https://github.com/mr-pixel-kg/mpXappointment/commit/f8429677bed7612cabcd3b9a6f8686b4dbc88a5f))


### Bug Fixes

* env mapping in docker compose ([9c0dd71](https://github.com/mr-pixel-kg/mpXappointment/commit/9c0dd713b0e3b5b96ac08a58a6b786a95bc25936))
* oauth flow emits ([5dd87a5](https://github.com/mr-pixel-kg/mpXappointment/commit/5dd87a5455114fbefe1a101ff7859141adee61a5))
* **web:** oauth flow in frontend plugin config ([769a935](https://github.com/mr-pixel-kg/mpXappointment/commit/769a93541e7ebdac77142870321ecb49dfa5f1ec))
* **web:** plugin config select field enter custom button size ([efa712f](https://github.com/mr-pixel-kg/mpXappointment/commit/efa712f3ba751d762c47a46744d273ce1084bd34))


### Code Refactoring

* **i18n:** missing "ms" translation in i18n ([9f86cfe](https://github.com/mr-pixel-kg/mpXappointment/commit/9f86cfea5294a1730d39187f62d598071d1f5fe3))


### Continuous Integration

* add api and web label to dependabot ([2f3555e](https://github.com/mr-pixel-kg/mpXappointment/commit/2f3555e67023c99e723b0ae5bbc584cf461edcb5))

## [0.3.0](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.2.9...v0.3.0) (2026-01-31)


### Features

* status indicator in dashboard ([26b242c](https://github.com/mr-pixel-kg/mpXappointment/commit/26b242c71cc39acf5cc8232424523d14479e8860))
* status module ([4622d15](https://github.com/mr-pixel-kg/mpXappointment/commit/4622d155796afcab274565d26a3a372f493c548d))

## [0.2.9](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.2.8...v0.2.9) (2026-01-30)


### Features

* **api:** health checks for plugins ([d008477](https://github.com/mr-pixel-kg/mpXappointment/commit/d0084775721bcade347db7fe3e732e52619d7613))


### Bug Fixes

* cross organization audit logs leak ([0a00ee2](https://github.com/mr-pixel-kg/mpXappointment/commit/0a00ee289831001d400c25f41997cb67ca4e1ae3))
* missing default values for maxforms in quota dialog ([cb3a8ee](https://github.com/mr-pixel-kg/mpXappointment/commit/cb3a8ee7ac5d99e47caf3387ac49869483a21c04))


### Code Refactoring

* improved typing of pluginid in health endpoints ([edd14dd](https://github.com/mr-pixel-kg/mpXappointment/commit/edd14ddc5a99c63eba6ad6ae3b06ac4774a0d504))

## [0.2.8](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.2.7...v0.2.8) (2026-01-29)


### Features

* add form limit to quota ([934174f](https://github.com/mr-pixel-kg/mpXappointment/commit/934174f50ca6e560960e1f1e208afd96b062198e))
* **api:** transfer ownership endpoint ([df1f4e6](https://github.com/mr-pixel-kg/mpXappointment/commit/df1f4e6bcc5ea201d314a1fbc23c9ea4311631ac))
* stats dashboard ([ee09fea](https://github.com/mr-pixel-kg/mpXappointment/commit/ee09fea0130f8918da0e569a82773c6064b30a64))
* **web:** transfer ownership ([a8d6c92](https://github.com/mr-pixel-kg/mpXappointment/commit/a8d6c9247744bbc120b43ab904de52023f89e49c))


### Bug Fixes

* exclude empty strings for i18n lint ([ec51e59](https://github.com/mr-pixel-kg/mpXappointment/commit/ec51e594cb50e2b80e5d57f658cb4b1204d4f005))
* user id fetch for membership creation on organization creation ([650f47a](https://github.com/mr-pixel-kg/mpXappointment/commit/650f47ab1ab4b5e4fa0c3caeb4f31a9bf63e0793))


### Tests

* reworked api tests ([dd9105a](https://github.com/mr-pixel-kg/mpXappointment/commit/dd9105a1518b4fe2e0e5aea05a3e0d8ef3429cdb))

## [0.2.7](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.2.6...v0.2.7) (2026-01-27)


### Features

* forget password ([39e0e05](https://github.com/mr-pixel-kg/mpXappointment/commit/39e0e05a625b06422dbd3ffd0341a84bef732a7b))


### Bug Fixes

* break in auth footer ([4341c31](https://github.com/mr-pixel-kg/mpXappointment/commit/4341c3167101e7c2051875ac53876d41397be2f2))

## [0.2.6](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.2.5...v0.2.6) (2026-01-23)


### Features

* better mail audits ([43e70a6](https://github.com/mr-pixel-kg/mpXappointment/commit/43e70a6ea652e185ba6df869002ce729ddf1435e))


### Bug Fixes

* invite view redirect on fail ([985331b](https://github.com/mr-pixel-kg/mpXappointment/commit/985331b38bd60d1b74f5023e6e9be9c5548f8428))
* membership remove from org ([4645ffa](https://github.com/mr-pixel-kg/mpXappointment/commit/4645ffa029b610efdbafccb8592ef0c15c85a80c))

## [0.2.5](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.2.4...v0.2.5) (2026-01-23)


### Features

* queue system ([3e54f4a](https://github.com/mr-pixel-kg/mpXappointment/commit/3e54f4a35e5d2d560c8381239a300185fceff7d1))


### Bug Fixes

* missing env mapping in docker compose ([49b24ee](https://github.com/mr-pixel-kg/mpXappointment/commit/49b24ee82c62254e42574b86e91653d0cd006b2b))
* raw text ([f05467c](https://github.com/mr-pixel-kg/mpXappointment/commit/f05467c863e5c28449844e6b18ee522b7fb640ed))
* redundant id columns ([972ad33](https://github.com/mr-pixel-kg/mpXappointment/commit/972ad3389f740e996d60af7efefbdad10d85f436))

## [0.2.4](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.2.3...v0.2.4) (2026-01-23)


### Features

* get link or code of invite as admin ([f5f61b4](https://github.com/mr-pixel-kg/mpXappointment/commit/f5f61b40db7ebd60403066854a1965f402b61221))
* handle org change in calendars and forms ([41742d7](https://github.com/mr-pixel-kg/mpXappointment/commit/41742d70fce6e789522c979ad3765d6adaf9e375))


### Bug Fixes

* add swagger enabled map in docker compose ([dfaa420](https://github.com/mr-pixel-kg/mpXappointment/commit/dfaa4208c2ceafc08f35c23ab0c4d0dfc0bd8330))
* size of detect timezone button ([122e383](https://github.com/mr-pixel-kg/mpXappointment/commit/122e383194cc7a5922e6fcc6b54da3dd44e2b5db))


### Code Refactoring

* improved plugin cards ([bc6c526](https://github.com/mr-pixel-kg/mpXappointment/commit/bc6c52697b918d44158b9b8fd40ca4752631a56d))

## [0.2.3](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.2.2...v0.2.3) (2026-01-22)


### Bug Fixes

* language for invite mail ([f4fe8b6](https://github.com/mr-pixel-kg/mpXappointment/commit/f4fe8b6b6f425fd7a29b96d36cc004ec0fdd69c5))

## [0.2.2](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.2.1...v0.2.2) (2026-01-22)


### Bug Fixes

* bypass permission check for global admin ([87bbfa0](https://github.com/mr-pixel-kg/mpXappointment/commit/87bbfa03dc8107bdc418bc1230bc6461ad47f97b))
* changelog generation ([4caa64e](https://github.com/mr-pixel-kg/mpXappointment/commit/4caa64e90440c30c66e275c877199b0ec639849f))

## [0.2.1](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.2.0...v0.2.1) (2026-01-22)


### Features

* ui permissions ([2de5517](https://github.com/mr-pixel-kg/mpXappointment/commit/2de5517f6a00974c4da8c186d8c93c4b33fe3cb6))


### Bug Fixes

* ignore node types dependabot ([8d8abcc](https://github.com/mr-pixel-kg/mpXappointment/commit/8d8abcc5ecff4e0924e91679aa5022f247c1391d))


### Continuous Integration

* add changelog generation ([c6fd33a](https://github.com/mr-pixel-kg/mpXappointment/commit/c6fd33afd6a249096dfbda40d09227138ee3192e))

## [0.2.0](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.22...v0.2.0) (2026-01-22)


### Features

* add availability module for calendar ([8c07a3e](https://github.com/mr-pixel-kg/mpXappointment/commit/8c07a3e0674b8c91b2415c0069657db19abdebe9))
* add avatar image to user dropdown ([3d3c53c](https://github.com/mr-pixel-kg/mpXappointment/commit/3d3c53c48813f24e5a9d7941b3ef86cd22bb57f6))
* add calendar system ([b1c73ff](https://github.com/mr-pixel-kg/mpXappointment/commit/b1c73ffeb1bd37df6d032deaac8c04373f03fdf4))
* add danger theme to logout button ([1d6affc](https://github.com/mr-pixel-kg/mpXappointment/commit/1d6affc4e38ddddb014001c233cde220611343da))
* add language to user entity and localization in api and web ([c792a6e](https://github.com/mr-pixel-kg/mpXappointment/commit/c792a6ecc8e453fc34be06709f2d2fa6ce8e2754))
* add more audit logs ([1732cec](https://github.com/mr-pixel-kg/mpXappointment/commit/1732ceca154c74061c47d31952bd93be774b6262))
* add redis to api ([5f84deb](https://github.com/mr-pixel-kg/mpXappointment/commit/5f84deb17322fecf42bf8f92209a68dfdb167e8c))
* add settings in dashboard ([11995d9](https://github.com/mr-pixel-kg/mpXappointment/commit/11995d9dfd0232a9bd20d0d2454688fe4a88c093))
* add traefik book suffix strip ([2db53db](https://github.com/mr-pixel-kg/mpXappointment/commit/2db53db806d7bc9ba994b5ed70b3865bbd42bac7))
* admin dashboard ([9b6cbdf](https://github.com/mr-pixel-kg/mpXappointment/commit/9b6cbdf7733f2606ff6b59a4dd108394458c9deb))
* **api:** media module for storage ([f7af421](https://github.com/mr-pixel-kg/mpXappointment/commit/f7af4212038a8f9f2ae845e3057768bf34ecab4b))
* **api:** user avatar ([46e133a](https://github.com/mr-pixel-kg/mpXappointment/commit/46e133a133804613cca2dbde6fe762554684a468))
* appointment booking ([b917cb1](https://github.com/mr-pixel-kg/mpXappointment/commit/b917cb139415df986dc7114514faaa0cc623dbcd))
* appointments manager view ([1995977](https://github.com/mr-pixel-kg/mpXappointment/commit/199597709721de134c7c0cec84c8ffcab945786a))
* appointments, forms, form builder, form rendering ([6a5bbbc](https://github.com/mr-pixel-kg/mpXappointment/commit/6a5bbbc02eb848df4533f1047243a23c33ca9a01))
* book subdomain traefik ([064eb4f](https://github.com/mr-pixel-kg/mpXappointment/commit/064eb4f22835c93186b8c2f2b2c3a5ae2e835c40))
* calendar avatars ([73b68eb](https://github.com/mr-pixel-kg/mpXappointment/commit/73b68eb4accece576e5c80649e47b3c979a1597d))
* calendar manager ([453f473](https://github.com/mr-pixel-kg/mpXappointment/commit/453f4733d5c2d0170b9899d3bb05e79bc0173611))
* calendar settings in frontend ([bfd2912](https://github.com/mr-pixel-kg/mpXappointment/commit/bfd2912b35221094a45c685d5b29a5568bf6784e))
* consistent page header ([3388937](https://github.com/mr-pixel-kg/mpXappointment/commit/3388937d32868e7c0d50e66bc9796c0a77847542))
* database and storage health endpoints ([893894a](https://github.com/mr-pixel-kg/mpXappointment/commit/893894aa768b0bb708144a773d5a55ea063b32cd))
* default tab for organization add dialog ([267c601](https://github.com/mr-pixel-kg/mpXappointment/commit/267c60100fe7c20298b23130218b15a50455c2d0))
* form api module ([cdc8ec5](https://github.com/mr-pixel-kg/mpXappointment/commit/cdc8ec5e258273c26d4282a28fcca0b1eec4edce))
* format and lint for tsx ([9552371](https://github.com/mr-pixel-kg/mpXappointment/commit/955237179e377084b071731ca4f943e2533219b3))
* frontend forms management ([fffc5c7](https://github.com/mr-pixel-kg/mpXappointment/commit/fffc5c7c20fc779680bd45cd5e55252996deb3c9))
* frontend setup and auth ([ea33ecc](https://github.com/mr-pixel-kg/mpXappointment/commit/ea33eccefd4a8eb8491159a7af5d5035e052d452))
* healthchecks ([1b7aada](https://github.com/mr-pixel-kg/mpXappointment/commit/1b7aada28289b67044f4fe61af327b83028dc688))
* implemented mail system ([2d62155](https://github.com/mr-pixel-kg/mpXappointment/commit/2d621558ca3fd85761cf523b760a9bc6b11ff57b))
* implemented missing mail templates ([82b9f23](https://github.com/mr-pixel-kg/mpXappointment/commit/82b9f239fd84700bc4e3b2ee48565937dbe3010d))
* invite code ([40797ae](https://github.com/mr-pixel-kg/mpXappointment/commit/40797ae81bc4dbb190514b0d831835d83908c755))
* invite frontend view ([f6c7c0b](https://github.com/mr-pixel-kg/mpXappointment/commit/f6c7c0b43cba3243abd0e6f85e27cf847a5a2880))
* lefthook setup ([211369a](https://github.com/mr-pixel-kg/mpXappointment/commit/211369af44e887a953da8bd4b90103b60906fbdc))
* log level env ([b0f4603](https://github.com/mr-pixel-kg/mpXappointment/commit/b0f4603172a416bb753aeb8f3b36d58b6d9756cc))
* name in invite email ([84d8870](https://github.com/mr-pixel-kg/mpXappointment/commit/84d887073e45457958ff5445c012f756d937b0a8))
* organization invitations and memberships modules ([64a7408](https://github.com/mr-pixel-kg/mpXappointment/commit/64a7408888aa45e8e0cc9519b8d1029e94838933))
* pgadmin service ([89200d7](https://github.com/mr-pixel-kg/mpXappointment/commit/89200d7f0b72c7e1a670804192c71ca2e3afd458))
* plugin infrastructure and microsoft calendar integration ([88f8138](https://github.com/mr-pixel-kg/mpXappointment/commit/88f8138fcc2cae7dea6c4e1a218865b5329f8578))
* quota limit in logic ([f8de5b2](https://github.com/mr-pixel-kg/mpXappointment/commit/f8de5b225715afd758c792c2349d140e92cb1f71))
* rbac inline checks ([c3cf67c](https://github.com/mr-pixel-kg/mpXappointment/commit/c3cf67ca65a3cd385bbbee7ff10a46a7519fee8c))
* rbac, auth, audit, user system ([9cce2de](https://github.com/mr-pixel-kg/mpXappointment/commit/9cce2de65521cac70af274e1a134da97da6f99ec))
* refactor endpoints so i can use crud for admin ([db02504](https://github.com/mr-pixel-kg/mpXappointment/commit/db02504235664884bc044a73b86226299c8ce17a))
* search in pagination ([de84072](https://github.com/mr-pixel-kg/mpXappointment/commit/de840725ff9810c7d79e1fb3e26e29da8441c14b))
* soft delete membership fix ([e493969](https://github.com/mr-pixel-kg/mpXappointment/commit/e493969cca84bf08546e4320e963153684097346))
* sub nav items ([6c4b849](https://github.com/mr-pixel-kg/mpXappointment/commit/6c4b849aec22d40dfc36e8a2db2aa77013e178d2))
* web book expose ([12bb87f](https://github.com/mr-pixel-kg/mpXappointment/commit/12bb87f468aa2c10f118ec77de2c860897ff2431))
* web version ([b8fa17d](https://github.com/mr-pixel-kg/mpXappointment/commit/b8fa17d47ec9684eba3b0c46b6c6122099f77520))
* **web:** add api wrapper for calendar system ([335fc59](https://github.com/mr-pixel-kg/mpXappointment/commit/335fc594d6e5042df081d208cf5f2b5c94d9647f))
* **web:** add favicon ([84b0097](https://github.com/mr-pixel-kg/mpXappointment/commit/84b009793a603456b2b49d494542d2e419eb1a9f))
* **web:** avatar in settings ([de7a589](https://github.com/mr-pixel-kg/mpXappointment/commit/de7a5893f9d129fdcfafcb24f0221cb388edd720))
* **web:** organization create dialog ([769fa4d](https://github.com/mr-pixel-kg/mpXappointment/commit/769fa4d33c5435fd143756be2fdd98afca8ae1a5))
* **web:** organization management ([c5a4e31](https://github.com/mr-pixel-kg/mpXappointment/commit/c5a4e31ce4fe247be5b37e17f028d1eb728d7820))
* **web:** version badge ([be3ee20](https://github.com/mr-pixel-kg/mpXappointment/commit/be3ee2032f945b2da86fcca78047d26238ef33ad))
* wrong danger button color in all alert dialogs ([4826cb0](https://github.com/mr-pixel-kg/mpXappointment/commit/4826cb05eb0b14bcaba53df52de64d554e3d6a88))


### Bug Fixes

* add missing expose decorator ([d6dcd11](https://github.com/mr-pixel-kg/mpXappointment/commit/d6dcd1132831b7dda02c94e7e21cca1f4baaba95))
* avatars shadcn-vue component ([7f09ffd](https://github.com/mr-pixel-kg/mpXappointment/commit/7f09ffdaea92cc76d74cdd1967f147fd404ae6e9))
* book subdomain ([f758f70](https://github.com/mr-pixel-kg/mpXappointment/commit/f758f706d1e1b6e8963e8c2db489c95330b399bb))
* booking url ([c9c30bd](https://github.com/mr-pixel-kg/mpXappointment/commit/c9c30bd31833e61625f608afb82042ac81c5166a))
* build issues ([1c558d4](https://github.com/mr-pixel-kg/mpXappointment/commit/1c558d46dbb25e448cad54b22bfecb24f6483ca4))
* ci for main ([7455ce8](https://github.com/mr-pixel-kg/mpXappointment/commit/7455ce8354484b21ad7cd46654b929b94df8fec3))
* consistent view naming ([ad448cc](https://github.com/mr-pixel-kg/mpXappointment/commit/ad448cc8afc56a6acc238d1640414a292290ae4d))
* deletedat calls ([ec65104](https://github.com/mr-pixel-kg/mpXappointment/commit/ec651047caebeddd16aad177f1dbc2affe093588))
* description in add plugin dialog too long ([9aee2d8](https://github.com/mr-pixel-kg/mpXappointment/commit/9aee2d8d095c80362f62be2ca4d2ab7a867b59ae))
* destructive color button ([742ecb8](https://github.com/mr-pixel-kg/mpXappointment/commit/742ecb8758236f5f1ad303c08e1c58d41dfeebfe))
* dont allow any limits on free plan ([28d9fa8](https://github.com/mr-pixel-kg/mpXappointment/commit/28d9fa8d26daa049adbced7e06f76534dcdcbfe9))
* eslint prettier conflict ([64a14f3](https://github.com/mr-pixel-kg/mpXappointment/commit/64a14f37a85fa7d7e3bc22b5dd79c39a442fd81a))
* existing var typing ([2714ff0](https://github.com/mr-pixel-kg/mpXappointment/commit/2714ff045725c4e75da229b0a3ec2d568aff8e10))
* fix redirect ([64e6898](https://github.com/mr-pixel-kg/mpXappointment/commit/64e689874e8dfd2446ed9e81197361971a297c32))
* format validation i18n ([72f4726](https://github.com/mr-pixel-kg/mpXappointment/commit/72f4726509871ff6471728cfa03a3bcc9702509c))
* hostname ([5c45d32](https://github.com/mr-pixel-kg/mpXappointment/commit/5c45d322db45be6cb661baa55949833d0b77794b))
* linting issues ([e7b2232](https://github.com/mr-pixel-kg/mpXappointment/commit/e7b2232d7f0c27d13b048b2906edeb666a86f987))
* missing docker compose env mapping ([f356678](https://github.com/mr-pixel-kg/mpXappointment/commit/f356678470eff143464289235b6e0da7fbcf2c61))
* missing env map in docker compose ([e66cc85](https://github.com/mr-pixel-kg/mpXappointment/commit/e66cc85fc4870a62c220b1a0f673216e9561efbe))
* missing paid field ([41c7d06](https://github.com/mr-pixel-kg/mpXappointment/commit/41c7d06e5cd2a14e53b847fb6987cbe5433b43a2))
* nginx ([40c3fa1](https://github.com/mr-pixel-kg/mpXappointment/commit/40c3fa1e2bb06746c4ce395ba5fc4dc3c2780dd4))
* possible undefined ([6ce292e](https://github.com/mr-pixel-kg/mpXappointment/commit/6ce292eefdd7f180c2f000f7128d2ec7fba9251b))
* rbac unit test ([fbf5228](https://github.com/mr-pixel-kg/mpXappointment/commit/fbf522848fe5c107649e64f8417368075c8d035b))
* redis commander ([5a1b6df](https://github.com/mr-pixel-kg/mpXappointment/commit/5a1b6df4a8be4edd00fec8dc8e86f300e9b13d61))
* redis commander ([26a888b](https://github.com/mr-pixel-kg/mpXappointment/commit/26a888b73c3fe65ac19a45f5ea19bc213655f1a8))
* skeleton loading ([3629e92](https://github.com/mr-pixel-kg/mpXappointment/commit/3629e9247148638564a8c012b5d5dbc496322b37))
* typing ([cc0e536](https://github.com/mr-pixel-kg/mpXappointment/commit/cc0e5364dce9596b6a0ccee4186ac5ebf8de9e98))
* typing issues ([d767e06](https://github.com/mr-pixel-kg/mpXappointment/commit/d767e06d6e4ec679a18bae4b6fbbc2eba8ea096d))
* typing issues and calendar avatar responses ([5a8bc36](https://github.com/mr-pixel-kg/mpXappointment/commit/5a8bc36f31dd2416fa30fb0b269412533c7dd599))
* typing missmatch ([be39eb8](https://github.com/mr-pixel-kg/mpXappointment/commit/be39eb8a74e4e3fca8367a49fda166e027ac8493))
* update envs ([587ea87](https://github.com/mr-pixel-kg/mpXappointment/commit/587ea8796e5ccbc18743eeabfdee1c4edabc3976))
* verify frontend route ([86b4be8](https://github.com/mr-pixel-kg/mpXappointment/commit/86b4be82a34aabee5c25b08105cd9e78703cbe14))
* **web:** booking url detection in router ([3a813f7](https://github.com/mr-pixel-kg/mpXappointment/commit/3a813f7b2b9169f97e678415237a0910b23dc4d0))
* **web:** booking url detection in router ([7f5da96](https://github.com/mr-pixel-kg/mpXappointment/commit/7f5da9667cd7f4b770035f5d243af0ea2f3c5f9d))
* **web:** no default en in html entry ([945eb72](https://github.com/mr-pixel-kg/mpXappointment/commit/945eb72613c26e9d560fe69ccbd79278611ffcd0))


### Code Refactoring

* add breadcrumbs to setting tabs ([bfbcf27](https://github.com/mr-pixel-kg/mpXappointment/commit/bfbcf27a4926b78fa033ea1063404d38300248d8))
* **api:** updated rbac config ([51512d9](https://github.com/mr-pixel-kg/mpXappointment/commit/51512d9d6da540ad71664b4413066848adc2c6e0))
* better docker stack rollout ([a59a147](https://github.com/mr-pixel-kg/mpXappointment/commit/a59a1473b5c418d98186c7ea69e6c0fa012e4d9e))
* better env handeling ([e7a8e4b](https://github.com/mr-pixel-kg/mpXappointment/commit/e7a8e4b7fcd697f6684ce819f70789904288b570))
* improved form step templates ([11e61c0](https://github.com/mr-pixel-kg/mpXappointment/commit/11e61c0de6d0d58b8a6680bd60711e049b106fd8))
* remove role badge in nav user button trigger ([d5c30da](https://github.com/mr-pixel-kg/mpXappointment/commit/d5c30da1501a45789e0489e0196a795250a11454))
* removed soft delete for forms and calendar ([de676a6](https://github.com/mr-pixel-kg/mpXappointment/commit/de676a6eb88ff61ac5863486642716c3163c285f))
* removed useless key shortcut ([bbe11dc](https://github.com/mr-pixel-kg/mpXappointment/commit/bbe11dc6dbacdf0b39da3f8755da9daf8504d19b))
* rewrote the version badge for better placement ([3cfb6a7](https://github.com/mr-pixel-kg/mpXappointment/commit/3cfb6a7adb24513012ef6a0f90b049223e990781))
* rm ([7c06367](https://github.com/mr-pixel-kg/mpXappointment/commit/7c06367abc10d59fbddfa9307a79d1b3214a54cf))
* runtime envs ([5cf6f29](https://github.com/mr-pixel-kg/mpXappointment/commit/5cf6f2902f104ff531a32404610b8faf4c30a367))
* swagger docs decorator ([fc1bce1](https://github.com/mr-pixel-kg/mpXappointment/commit/fc1bce10228df8f00dba4307e306442793e3f851))
* update and fixes ([00b6a3c](https://github.com/mr-pixel-kg/mpXappointment/commit/00b6a3cebd3b220264e02b18763a9820656328c1))
* use package.json version in cicd ([eb79524](https://github.com/mr-pixel-kg/mpXappointment/commit/eb79524c0a9c45eff41659c87bfd48154f7d7aaa))
* use web_ prefix and add url env ([08a4b0f](https://github.com/mr-pixel-kg/mpXappointment/commit/08a4b0f642a518b66c0954595fecbbb008555219))
* username and email change in navuser ([0c0c233](https://github.com/mr-pixel-kg/mpXappointment/commit/0c0c2336733ac0618a125b14410b68cc0ec7e8f6))
* using debug logger for less verbose logs ([f944117](https://github.com/mr-pixel-kg/mpXappointment/commit/f944117b5292bdb66da51feff0cb5bd37ca9020e))
* **web:** remove actions header in tables ([d115a74](https://github.com/mr-pixel-kg/mpXappointment/commit/d115a744ba72022dec8fc894e5191636403e46f8))


### Tests

* implemented unit tests for api ([7983857](https://github.com/mr-pixel-kg/mpXappointment/commit/7983857e47fce66ab6663c4b8835c11ad4b24a35))

## [0.1.22](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.21...v0.1.22) (2025-12-04)


### Bug Fixes

* appointment ews body ([11df788](https://github.com/mr-pixel-kg/mpXappointment/commit/11df7884cb25f2da658fcf0c2dd0b2efe4e9a667))

## [0.1.21](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.20...v0.1.21) (2025-11-27)

## [0.1.20](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.19...v0.1.20) (2025-11-27)

## [0.1.19](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.18...v0.1.19) (2025-11-27)

## [0.1.18](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.17...v0.1.18) (2025-11-10)

## [0.1.17](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.16...v0.1.17) (2025-10-28)

## [0.1.16](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.15...v0.1.16) (2025-10-28)

## [0.1.15](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.14...v0.1.15) (2025-10-27)

## [0.1.14](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.13...v0.1.14) (2025-10-27)


### Features

* add calendar-level plugin management Vue components ([36faa83](https://github.com/mr-pixel-kg/mpXappointment/commit/36faa83c14f06276f6c08c29541699d9db9f3b2d))
* add migration addContributorRoleSpectator ([b72e0d9](https://github.com/mr-pixel-kg/mpXappointment/commit/b72e0d93737a4b99b1b9236ad1bf724b0febfb45))
* add migration addContributorRoleSpectator ([97ac59d](https://github.com/mr-pixel-kg/mpXappointment/commit/97ac59d779963b18c5265ba37d57f69c0e1d7fea))
* add migration CascadeOrganizationDelete ([fffcd84](https://github.com/mr-pixel-kg/mpXappointment/commit/fffcd8461c06d1ba909ff713904975dd268f7624))
* add migration CascadeOrganizationDelete ([043ab60](https://github.com/mr-pixel-kg/mpXappointment/commit/043ab6008ed89b8deb1181b22c3fb78292269d35))
* add migration FixCalendarOrgSlug ([e6dcde4](https://github.com/mr-pixel-kg/mpXappointment/commit/e6dcde40333d82b117a6d35b0a7e9bd6f0591eb8))
* add migration FixCalendarOrgSlug ([97d7910](https://github.com/mr-pixel-kg/mpXappointment/commit/97d7910b64590730041c9876e735fc9e074b9976))
* add migration PluginSystemV2 ([010c9ee](https://github.com/mr-pixel-kg/mpXappointment/commit/010c9eee5d3fb048b982cd98d12b9cca167cc208))
* add migration PluginSystemV2 ([4049142](https://github.com/mr-pixel-kg/mpXappointment/commit/4049142658a744431841ab510d19ef9ccb37f971))


### Bug Fixes

* plugin health config id ([6435503](https://github.com/mr-pixel-kg/mpXappointment/commit/64355039d72f54b34ae8cef45b670164662a7ce9))

## [0.1.13](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.12...v0.1.13) (2025-10-02)

## [0.1.12](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.11...v0.1.12) (2025-10-02)

## [0.1.11](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.10...v0.1.11) (2025-10-02)

## [0.1.10](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.9...v0.1.10) (2025-10-02)

## [0.1.9](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.8...v0.1.9) (2025-10-02)

## [0.1.8](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.7...v0.1.8) (2025-10-02)

## [0.1.7](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.6...v0.1.7) (2025-09-25)

## [0.1.6](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.5...v0.1.6) (2025-09-25)

## [0.1.5](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.4...v0.1.5) (2025-09-25)

## [0.1.4](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.3...v0.1.4) (2025-09-25)

## [0.1.3](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.2...v0.1.3) (2025-09-25)

## [0.1.2](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.1...v0.1.2) (2025-09-25)

## [0.1.1](https://github.com/mr-pixel-kg/mpXappointment/compare/v0.1.0...v0.1.1) (2025-09-25)

## 0.1.0 (2025-09-24)


### Bug Fixes

* termination of plugin health checker ([69f5207](https://github.com/mr-pixel-kg/mpXappointment/commit/69f5207640f756cdadb6c297026d55427db84f62))
* termination of plugin health checker ([5948ccf](https://github.com/mr-pixel-kg/mpXappointment/commit/5948ccf208e24f569bcd24a86023fb59f1ea9fd2))
