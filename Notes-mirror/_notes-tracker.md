# Notes Tracker

This file tracks all notes created in the Notes-mirror directory to maintain organization and avoid duplicates.

## Current Structure

### Smart Contract Patterns/
- **UUPS-vs-Transparent-Proxy.md** - Comparison between UUPS and Transparent Proxy patterns, including raw implementations

## Notes Status
- Total notes: 1
- Last updated: 2025-08-24
- Current depth: 2 levels (max 3 allowed)

## Topics Covered
- UUPS proxy pattern implementation (raw vs OpenZeppelin)
- Transparent proxy pattern comparison
- Upgrade mechanism differences
- Gas efficiency comparisons
- Security considerations
- **OpenZeppelin UUPS explanation** - Detailed explanation of where upgrade logic resides and why UUPS is more gas efficient
- **Raw UUPS implementation flow** - Step-by-step analysis of raw UUPS proxy calls and upgrade flows, governance architecture comparison

## Future Organization
- Keep proxy-related notes under Smart Contract Patterns/
- Add separate folders for specific topics if they grow beyond 3-4 notes
- Consider sub-categorization by complexity level (Basic/Advanced) if needed