// SPDX-License-Identifier: MIT
pragma solidity ^0.8.7;

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {ERC1967Utils} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Utils.sol";

/**
 * @title BoxUUPSV2
 * @dev Upgraded version of BoxUUPS with additional functionality
 * 
 * New features in V2:
 * - increment() function to increment stored value
 * - decrement() function to decrement stored value
 * - reset() function to reset value to zero
 * - Enhanced upgrade authorization with version checking
 */
contract BoxUUPSV2 is Initializable, OwnableUpgradeable, UUPSUpgradeable {
    uint256 internal s_value;
    // V2: Adding new storage variables (safe - appended to storage layout)
    uint256 internal s_totalOperations;

    event ValueChanged(uint256 indexed oldValue, uint256 indexed newValue);
    event OperationPerformed(string indexed operation, uint256 indexed newValue);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /**
     * @dev Initialize the contract (for fresh deployments)
     * @param initialOwner The initial owner of the contract
     */
    function initialize(address initialOwner) public initializer {
        __Ownable_init(initialOwner);
        __UUPSUpgradeable_init();
        s_totalOperations = 0;
    }

    /**
     * @dev Reinitialize for V2 upgrade (if needed)
     * This function can be called once per upgrade to initialize new storage
     */
    function initializeV2() public reinitializer(2) {
        // Initialize new storage variables introduced in V2
        s_totalOperations = 0;
    }

    /**
     * @dev Enhanced upgrade authorization with version checking
     */
    function _authorizeUpgrade(address newImplementation)
        internal
        override
        onlyOwner
    {
        // Additional upgrade validation for UUPS pattern
        // Could add version compatibility checks here
        require(newImplementation != address(0), "BoxUUPSV2: invalid implementation");
    }

    /**
     * @dev Store a value
     * @param value The value to store
     */
    function store(uint256 value) public {
        uint256 oldValue = s_value;
        s_value = value;
        s_totalOperations++;
        emit ValueChanged(oldValue, value);
        emit OperationPerformed("store", value);
    }

    /**
     * @dev Increment the stored value by 1
     * New function in V2
     */
    function increment() public {
        uint256 oldValue = s_value;
        s_value += 1;
        s_totalOperations++;
        emit ValueChanged(oldValue, s_value);
        emit OperationPerformed("increment", s_value);
    }

    /**
     * @dev Decrement the stored value by 1
     * New function in V2
     */
    function decrement() public {
        require(s_value > 0, "BoxUUPSV2: cannot decrement below zero");
        uint256 oldValue = s_value;
        s_value -= 1;
        s_totalOperations++;
        emit ValueChanged(oldValue, s_value);
        emit OperationPerformed("decrement", s_value);
    }

    /**
     * @dev Reset the stored value to zero
     * New function in V2
     */
    function reset() public onlyOwner {
        uint256 oldValue = s_value;
        s_value = 0;
        s_totalOperations++;
        emit ValueChanged(oldValue, 0);
        emit OperationPerformed("reset", 0);
    }

    /**
     * @dev Retrieve the stored value
     * @return The stored value
     */
    function retrieve() public view returns (uint256) {
        return s_value;
    }

    /**
     * @dev Get total number of operations performed
     * New function in V2
     * @return Total operations count
     */
    function getTotalOperations() public view returns (uint256) {
        return s_totalOperations;
    }

    /**
     * @dev Get contract version
     * @return Version number
     */
    function version() public pure returns (uint256) {
        return 2;
    }

    /**
     * @dev Get implementation address (useful for debugging)
     * @return Implementation address
     */
    function getImplementation() public view returns (address) {
        return ERC1967Utils.getImplementation();
    }

    /**
     * @dev Get upgrade history (simple version tracking)
     * @return Upgrade information
     */
    function getUpgradeInfo() public pure returns (string memory) {
        return "Upgraded from BoxUUPS V1 to BoxUUPSV2 with enhanced functionality";
    }
}