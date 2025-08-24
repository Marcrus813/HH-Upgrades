const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

/**
 * UUPS Deployment Module
 * 
 * UUPS (Universal Upgradeable Proxy Standard) deployment pattern:
 * 1. Deploy implementation contract (BoxUUPS)
 * 2. Deploy ERC1967Proxy pointing to implementation
 * 3. Initialize the proxy with owner address
 * 
 * Key differences from Transparent Proxy:
 * - Uses ERC1967Proxy instead of TransparentUpgradeableProxy
 * - No separate ProxyAdmin contract needed
 * - Upgrade logic is in the implementation contract
 * - More gas efficient
 */

const uupsProxyModule = buildModule("UUPSProxyModule", (m) => {
    const deployer = m.getAccount(0);
    
    // Deploy the implementation contract
    const boxUUPS = m.contract("BoxUUPS");
    
    // Encode the initialize function call
    const initializeCalldata = m.encodeFunctionCall(boxUUPS, "initialize", [deployer]);
    
    // Deploy ERC1967Proxy with implementation and initialization data
    const proxy = m.contract("ERC1967Proxy", [boxUUPS, initializeCalldata]);
    
    return { boxUUPS, proxy, deployer };
});

const boxUUPSModule = buildModule("BoxUUPSModule", (m) => {
    const { boxUUPS, proxy, deployer } = m.useModule(uupsProxyModule);
    
    // Create a contract instance at the proxy address with BoxUUPS ABI
    const boxProxy = m.contractAt("BoxUUPS", proxy);
    
    return { 
        boxUUPS,           // Implementation contract
        proxy,             // ERC1967Proxy contract  
        boxProxy,          // BoxUUPS interface at proxy address
        deployer 
    };
});

module.exports = boxUUPSModule;