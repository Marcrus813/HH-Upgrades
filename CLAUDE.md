# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Hardhat-based Ethereum project focused on learning smart contract upgrades using proxy patterns. The project demonstrates both Transparent Proxy Pattern and UUPS (Universal Upgradeable Proxy Standard) implementations using OpenZeppelin contracts.

## Common Commands

### Development
- `yarn h-compile` - Compile contracts 
- `yarn h-clean` - Clean build artifacts
- `yarn h-test` - Run tests on hardhat network
- `yarn h-test-s` - Run tests on Sepolia testnet
- `yarn h-node` - Start local hardhat node

### Deployment & Upgrades
- `yarn h-i-deploy` - Deploy using Hardhat Ignition
- `yarn h-s-deploy` - Deploy using scripts
- `yarn h-verify` - Verify contracts on Etherscan via Ignition
- `yarn h-run` - Run arbitrary Hardhat scripts

### Specific Ignition Deployment Examples
- `npx hardhat ignition deploy ignition/modules/ProxyModule.js --network localhost` - Deploy proxy with Box implementation
- `npx hardhat ignition deploy ignition/modules/UpgradeModule.js --network localhost` - Upgrade to BoxV2

## Architecture

### Proxy Pattern Implementation
The project demonstrates two proxy upgrade patterns:

1. **Transparent Proxy Pattern** (older approach):
   - Uses `TransparentUpgradeableProxy` from OpenZeppelin
   - Admin functions separated from user functions to avoid selector clashes
   - Proxy admin can't call implementation functions

2. **UUPS Pattern** (newer approach - current focus):
   - Upgrade logic embedded in implementation contracts
   - Uses `UUPSUpgradeable` from OpenZeppelin
   - More gas efficient, single proxy contract type

### Contract Structure
- `contracts/Box.sol` - Base implementation with UUPS upgrade capability
- `contracts/BoxV2.sol` - Upgraded version with additional `increment()` function
- `contracts/Proxies.sol` - Contains proxy-related contracts (if needed)

### Ignition Deployment Modules
- `ignition/modules/ProxyModule.js` - Deploys transparent proxy with Box implementation
- `ignition/modules/UpgradeModule.js` - Handles upgrade from Box to BoxV2

## Key Implementation Details

### UUPS Upgradeable Contracts
Both Box and BoxV2 follow proper UUPS upgrade patterns:
- Inherit from `Initializable`, `OwnableUpgradeable`, `UUPSUpgradeable`
- Constructor calls `_disableInitializers()` to prevent initialization on implementation
- Use `initialize()` instead of constructor for proxy initialization
- Override `_authorizeUpgrade()` with `onlyOwner` modifier for security

### Storage Layout Considerations
- New storage variables must be appended, never inserted between existing variables
- Both Box and BoxV2 maintain identical storage layout (`s_value` at same slot)
- Adding new functions is safe, but storage changes require careful planning

### Network Configuration
- Local development uses Hardhat network with Mainnet fork
- Sepolia testnet configured for live testing
- Block number forked: 22851531

## Development Notes

### Upgrade Safety Rules
1. Never change order of existing state variables
2. Never change types of existing state variables  
3. Never remove state variables
4. Always append new state variables
5. Be careful with inheritance order changes

### Testing Approach
The project uses Hardhat's built-in testing framework. When writing tests:
- Test both implementation and proxy behavior
- Verify storage persistence across upgrades
- Test upgrade authorization (only owner can upgrade)
- Test that initialization can't be called twice

### Gas Optimization
All Solidity compiler versions use optimizer with 100 runs and viaIR enabled for better gas efficiency.

## Standard Workflow

1. First think through the problem, read the codebase for relevant files, and write a plan to todo.md.
2. The plan should have a list of todo items that you can check off as you complete them
3. Before you begin working, check in with me and I will verify the plan.
4. Then, begin working on the todo items, marking them as complete as you go.
5. Please every step of the way just give me a high level explanation of what changes you made
6. Make every task and code change you do as simple as possible. We want to avoid making any massive or complex changes.
   Every change should impact as little code as possible. Everything is about simplicity.
7. Finally, add a review section to the todo.md file with a summary of the changes you made and any other relevant
   information.

## Project specs

- This is a learning project, so I would require your utmost accuracy, provide reference whenever possible.
- You will not edit codes unless I explicitly instruct you to, implicit instructions like "Complete" my code will mean:
  Provide examples
- I would need you to review my code, and you need to generate review notes in `Notes-mirror`, to keep things
  structured, you should strictly keep the structure of the project, treating `Notes-mirror` as root, and strictly
  follow one-file-one-note pattern, if referring to the same file, you should always update the existing one instead of
  creating a new file, note that this entry only affects code review, not note-taking
- For other notes like suggestions you should also keep them in `Notes-mirror`, and keep them organized, you should
  create folders with clear topics, subtopics to contain the corresponding notes
- You should try and make the arrangement clear avoid duplicates and massive expansions of file count, you should create
  another file in `Notes-mirror` to keep note just for yourself to reference in the future before creating notes, this
  is not restricted, as long as you get it done, you can choose a human-readable format that is most efficient for you
  to r/w, this note would also be used as a lookup table for me, the tracker file name should be: `_notes-tracker.md`
- Referencing this tracker file before your write and updating this file after your write is a must-have step
- When creating notes, you should follow this pattern: Broadest scope folder -> Some minor scope
  folder -> [the same process] -> Note file, you should go at most 3 folders deep starting from `Notes-mirror`, i.e.,
  max 3 levels of sub-folders
- When creating new dir or notes, you should follow the 3-level-sub-folder rule and come up with the optimal structure,
  when creating note, you should try and create with larger scope rather than the exact content, this should help you
  organize the expansion of notes
- If you are asked to make notes, you should first check if the new content can fit in any old notes, ideally
  you can just append contents, but if sometimes some similar topics exists but does not exactly match new content, you
  should first determine whether if it is possible to change old note's topic into more general one to include new
  content, if not, then you should move on to create new note
- As a fallback / final check, after creating new notes, you should always refer to the tracker to see if you can merge
  notes, and update your tracker if any change is needed and made