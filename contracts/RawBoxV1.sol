// SPDX-License-Identifier: MIT
pragma solidity ^0.8.7;

/**
 * @title RawBoxV1
 * @dev Raw implementation contract compatible with RawUUPSProxy
 * 
 * This demonstrates a minimal UUPS-compatible implementation without OpenZeppelin dependencies.
 * Key aspects:
 * 1. Manual initialization pattern (no Initializable.sol)
 * 2. Basic ownership pattern (no OwnableUpgradeable.sol)
 * 3. Manual upgrade authorization (no UUPSUpgradeable.sol)
 * 4. Proper storage layout for upgrades
 */
contract RawBoxV1 {
    // Storage layout - CRITICAL: Never change the order of these variables in upgrades!
    bool private initialized;
    address private owner;
    uint256 internal s_value;
    
    // Events
    event ValueChanged(uint256 indexed oldValue, uint256 indexed newValue);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event Initialized(address indexed initialOwner);

    // Errors
    error AlreadyInitialized();
    error NotInitialized();
    error NotOwner();
    error ZeroAddress();

    /**
     * @dev Modifier to check if the contract is initialized
     */
    modifier onlyInitialized() {
        if (!initialized) revert NotInitialized();
        _;
    }

    /**
     * @dev Modifier to restrict access to owner only
     */
    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    /**
     * @dev Initialize the contract (called once after deployment)
     * @param initialOwner The initial owner of the contract
     */
    function initialize(address initialOwner) external {
        if (initialized) revert AlreadyInitialized();
        if (initialOwner == address(0)) revert ZeroAddress();
        
        initialized = true;
        owner = initialOwner;
        
        emit Initialized(initialOwner);
        emit OwnershipTransferred(address(0), initialOwner);
    }

    /**
     * @dev Internal function to authorize upgrades
     * This is the key UUPS function that the proxy calls to check upgrade authorization
     * @param newImplementation Address of the new implementation contract
     */
    function _authorizeUpgrade(address newImplementation) external onlyOwner onlyInitialized {
        // Additional upgrade validation logic can be added here
        // For example: version compatibility checks, feature flags, etc.
        require(newImplementation.code.length > 0, "RawBoxV1: new implementation is not a contract");
    }

    /**
     * @dev Store a value
     * @param value The value to store
     */
    function store(uint256 value) external onlyInitialized {
        uint256 oldValue = s_value;
        s_value = value;
        emit ValueChanged(oldValue, value);
    }

    /**
     * @dev Retrieve the stored value
     * @return The stored value
     */
    function retrieve() external view onlyInitialized returns (uint256) {
        return s_value;
    }

    /**
     * @dev Get contract version
     * @return Version number
     */
    function version() external pure returns (uint256) {
        return 1;
    }

    /**
     * @dev Get the owner address
     * @return The current owner
     */
    function getOwner() external view returns (address) {
        return owner;
    }

    /**
     * @dev Check if contract is initialized
     * @return True if initialized, false otherwise
     */
    function isInitialized() external view returns (bool) {
        return initialized;
    }

    /**
     * @dev Transfer ownership to a new address
     * @param newOwner Address of the new owner
     */
    function transferOwnership(address newOwner) external onlyOwner onlyInitialized {
        if (newOwner == address(0)) revert ZeroAddress();
        
        address previousOwner = owner;
        owner = newOwner;
        
        emit OwnershipTransferred(previousOwner, newOwner);
    }

    /**
     * @dev Renounce ownership (sets owner to zero address)
     * WARNING: This will make the contract non-upgradeable!
     */
    function renounceOwnership() external onlyOwner onlyInitialized {
        address previousOwner = owner;
        owner = address(0);
        
        emit OwnershipTransferred(previousOwner, address(0));
    }
}