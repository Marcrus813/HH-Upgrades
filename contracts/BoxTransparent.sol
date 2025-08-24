// SPDX-License-Identifier: MIT
pragma solidity ^0.8.7;

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

/**
 * @title BoxTransparent
 * @dev Transparent Proxy implementation of Box contract
 * 
 * Key Transparent Proxy characteristics:
 * - Upgrade logic is handled by ProxyAdmin contract
 * - Uses TransparentUpgradeableProxy as the proxy contract
 * - Admin functions are separated to avoid selector clashes
 * - ProxyAdmin can't call implementation functions
 * - Implementation doesn't need upgrade logic
 */
contract BoxTransparent is Initializable, OwnableUpgradeable {
    uint256 internal s_value;

    event ValueChanged(uint256 indexed oldValue, uint256 indexed newValue);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /**
     * @dev Initialize the contract
     * @param initialOwner The initial owner of the contract
     */
    function initialize(address initialOwner) public initializer {
        __Ownable_init(initialOwner);
    }

    /**
     * @dev Store a value
     * @param value The value to store
     */
    function store(uint256 value) public {
        uint256 oldValue = s_value;
        s_value = value;
        emit ValueChanged(oldValue, value);
    }

    /**
     * @dev Retrieve the stored value
     * @return The stored value
     */
    function retrieve() public view returns (uint256) {
        return s_value;
    }

    /**
     * @dev Get contract version
     * @return Version number
     */
    function version() public pure returns (uint256) {
        return 1;
    }

    /**
     * @dev Get some metadata about the contract
     * @return Contract name
     */
    function contractName() public pure returns (string memory) {
        return "BoxTransparent";
    }
}