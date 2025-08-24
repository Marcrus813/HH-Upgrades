// SPDX-License-Identifier: MIT
pragma solidity ^0.8.7;

/**
 * @title RawBoxV2
 * @dev Upgraded version of RawBoxV1 - demonstrates safe storage layout preservation
 * 
 * This is the second version of the raw UUPS implementation that adds new functionality
 * while maintaining storage layout compatibility.
 * 
 * CRITICAL UPGRADE RULES DEMONSTRATED:
 * 1. NEVER change the order of existing storage variables
 * 2. NEVER change the type of existing storage variables
 * 3. NEVER remove existing storage variables
 * 4. Only APPEND new storage variables at the end
 * 5. Maintain function signatures for existing functions
 */
contract RawBoxV2 {
    // EXISTING Storage layout - MUST remain identical to RawBoxV1!
    bool private initialized;      // Slot 0
    address private owner;         // Slot 1  
    uint256 internal s_value;      // Slot 2
    
    // NEW Storage variables (safe to add at the end)
    uint256 private incrementCount; // Slot 3 - NEW in V2
    
    // Events (existing)
    event ValueChanged(uint256 indexed oldValue, uint256 indexed newValue);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event Initialized(address indexed initialOwner);
    
    // Events (new in V2)
    event Incremented(uint256 indexed newValue, uint256 indexed totalIncrements);

    // Errors (existing)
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
        require(newImplementation.code.length > 0, "RawBoxV2: new implementation is not a contract");
    }

    /**
     * @dev Store a value (existing function - must maintain same signature)
     * @param value The value to store
     */
    function store(uint256 value) external onlyInitialized {
        uint256 oldValue = s_value;
        s_value = value;
        emit ValueChanged(oldValue, value);
    }

    /**
     * @dev Retrieve the stored value (existing function - must maintain same signature)
     * @return The stored value
     */
    function retrieve() external view onlyInitialized returns (uint256) {
        return s_value;
    }

    /**
     * @dev NEW FUNCTION: Increment the stored value by 1
     * This is new functionality added in V2
     */
    function increment() external onlyInitialized {
        uint256 oldValue = s_value;
        s_value += 1;
        incrementCount += 1;
        
        emit ValueChanged(oldValue, s_value);
        emit Incremented(s_value, incrementCount);
    }

    /**
     * @dev NEW FUNCTION: Get the total number of increments performed
     * @return The total increment count
     */
    function getIncrementCount() external view onlyInitialized returns (uint256) {
        return incrementCount;
    }

    /**
     * @dev NEW FUNCTION: Increment by a specific amount
     * @param amount The amount to increment by
     */
    function incrementBy(uint256 amount) external onlyInitialized {
        uint256 oldValue = s_value;
        s_value += amount;
        incrementCount += 1; // Count each increment operation, regardless of amount
        
        emit ValueChanged(oldValue, s_value);
        emit Incremented(s_value, incrementCount);
    }

    /**
     * @dev Get contract version (updated for V2)
     * @return Version number
     */
    function version() external pure returns (uint256) {
        return 2;
    }

    /**
     * @dev Get the owner address (existing function)
     * @return The current owner
     */
    function getOwner() external view returns (address) {
        return owner;
    }

    /**
     * @dev Check if contract is initialized (existing function)
     * @return True if initialized, false otherwise
     */
    function isInitialized() external view returns (bool) {
        return initialized;
    }

    /**
     * @dev Transfer ownership to a new address (existing function)
     * @param newOwner Address of the new owner
     */
    function transferOwnership(address newOwner) external onlyOwner onlyInitialized {
        if (newOwner == address(0)) revert ZeroAddress();
        
        address previousOwner = owner;
        owner = newOwner;
        
        emit OwnershipTransferred(previousOwner, newOwner);
    }

    /**
     * @dev Renounce ownership (existing function)
     * WARNING: This will make the contract non-upgradeable!
     */
    function renounceOwnership() external onlyOwner onlyInitialized {
        address previousOwner = owner;
        owner = address(0);
        
        emit OwnershipTransferred(previousOwner, address(0));
    }
}