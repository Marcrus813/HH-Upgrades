const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

/**
 * Transparent Proxy Deployment Module
 * 
 * Transparent Proxy deployment pattern:
 * 1. Deploy implementation contract (BoxTransparent)
 * 2. Deploy TransparentUpgradeableProxy with implementation address and initialize data
 * 3. ProxyAdmin contract is automatically created by TransparentUpgradeableProxy
 * 4. Initialize the proxy with owner address
 * 
 * Key characteristics:
 * - Uses TransparentUpgradeableProxy
 * - Automatic ProxyAdmin contract creation
 * - Admin functions separated from user functions
 * - ProxyAdmin can't call implementation functions
 */

const transparentProxyModule = buildModule("TransparentProxyModule", (m) => {
    const deployer = m.getAccount(0);
    
    // Deploy the implementation contract
    const boxTransparent = m.contract("BoxTransparent");
    
    // Encode the initialize function call
    const initializeCalldata = m.encodeFunctionCall(boxTransparent, "initialize", [deployer]);
    
    // Deploy TransparentUpgradeableProxy
    // Parameters: implementation, admin (deployer), initializeCalldata
    const proxy = m.contract("TransparentUpgradeableProxy", [
        boxTransparent, 
        deployer,
        initializeCalldata
    ]);
    
    // Get the ProxyAdmin address from the AdminChanged event
    const proxyAdminAddress = m.readEventArgument(proxy, "AdminChanged", "newAdmin");
    const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
    
    return { 
        boxTransparent,    // Implementation contract
        proxy,             // TransparentUpgradeableProxy contract
        proxyAdmin,        // ProxyAdmin contract
        deployer 
    };
});

const boxTransparentModule = buildModule("BoxTransparentModule", (m) => {
    const { boxTransparent, proxy, proxyAdmin, deployer } = m.useModule(transparentProxyModule);
    
    // Create a contract instance at the proxy address with BoxTransparent ABI
    const boxProxy = m.contractAt("BoxTransparent", proxy);
    
    return { 
        boxTransparent,    // Implementation contract
        proxy,             // TransparentUpgradeableProxy contract
        proxyAdmin,        // ProxyAdmin contract
        boxProxy,          // BoxTransparent interface at proxy address
        deployer 
    };
});

module.exports = boxTransparentModule;