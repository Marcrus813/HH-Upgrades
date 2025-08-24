const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

/**
 * Comprehensive test suite comparing UUPS vs Transparent Proxy patterns
 * 
 * This test suite demonstrates and compares:
 * 1. Deployment costs and gas efficiency
 * 2. Upgrade mechanisms and security
 * 3. Storage layout preservation
 * 4. Administrative control differences
 * 5. Function call overhead
 */

describe("UUPS vs Transparent Proxy Comparison", function() {
    let owner, user;
    let boxUUPS, boxTransparent;
    let boxUUPSV2, boxTransparentV2;
    let uupsProxy, transparentProxy, proxyAdmin;
    
    beforeEach(async function() {
        [owner, user] = await ethers.getSigners();
        
        // Deploy implementation contracts
        const BoxUUPS = await ethers.getContractFactory("BoxUUPS");
        const BoxTransparent = await ethers.getContractFactory("BoxTransparent");
        const BoxUUPSV2 = await ethers.getContractFactory("BoxUUPSV2");
        const BoxTransparentV2 = await ethers.getContractFactory("BoxTransparentV2");
        
        boxUUPS = await BoxUUPS.deploy();
        boxTransparent = await BoxTransparent.deploy();
        boxUUPSV2 = await BoxUUPSV2.deploy();
        boxTransparentV2 = await BoxTransparentV2.deploy();
        
        await boxUUPS.waitForDeployment();
        await boxTransparent.waitForDeployment();
        await boxUUPSV2.waitForDeployment();
        await boxTransparentV2.waitForDeployment();
        
        // Deploy UUPS proxy
        const ERC1967Proxy = await ethers.getContractFactory("ERC1967Proxy");
        const initializeCalldata = boxUUPS.interface.encodeFunctionData("initialize", [owner.address]);
        uupsProxy = await ERC1967Proxy.deploy(await boxUUPS.getAddress(), initializeCalldata);
        await uupsProxy.waitForDeployment();
        
        // Deploy Transparent proxy
        const TransparentUpgradeableProxy = await ethers.getContractFactory("TransparentUpgradeableProxy");
        const initializeCalldata2 = boxTransparent.interface.encodeFunctionData("initialize", [owner.address]);
        transparentProxy = await TransparentUpgradeableProxy.deploy(
            await boxTransparent.getAddress(),
            owner.address,
            initializeCalldata2
        );
        await transparentProxy.waitForDeployment();
        
        // Get ProxyAdmin address
        const filter = transparentProxy.filters.AdminChanged();
        const events = await transparentProxy.queryFilter(filter);
        const proxyAdminAddress = events[0].args.newAdmin;
        proxyAdmin = await ethers.getContractAt("ProxyAdmin", proxyAdminAddress);
    });
    
    describe("Deployment Analysis", function() {
        it("Should compare deployment costs", async function() {
            // Compare deployment gas costs
            const uupsDeploymentTx = await boxUUPS.deploymentTransaction();
            const transparentDeploymentTx = await boxTransparent.deploymentTransaction();
            const uupsProxyTx = await uupsProxy.deploymentTransaction();
            const transparentProxyTx = await transparentProxy.deploymentTransaction();
            
            console.log("\\n=== Deployment Gas Costs ===");
            console.log(`UUPS Implementation: ${uupsDeploymentTx.gasLimit}`);
            console.log(`Transparent Implementation: ${transparentDeploymentTx.gasLimit}`);
            console.log(`UUPS Proxy: ${uupsProxyTx.gasLimit}`);
            console.log(`Transparent Proxy: ${transparentProxyTx.gasLimit}`);
            
            // UUPS should be more efficient due to simpler proxy
            expect(Number(uupsProxyTx.gasLimit)).to.be.lessThan(Number(transparentProxyTx.gasLimit));
        });
        
        it("Should verify contract addresses and ownership", async function() {
            const uupsBox = await ethers.getContractAt("BoxUUPS", await uupsProxy.getAddress());
            const transparentBox = await ethers.getContractAt("BoxTransparent", await transparentProxy.getAddress());
            
            expect(await uupsBox.owner()).to.equal(owner.address);
            expect(await transparentBox.owner()).to.equal(owner.address);
            expect(await proxyAdmin.owner()).to.equal(owner.address);
        });
    });
    
    describe("Storage and Functionality", function() {
        it("Should have identical storage behavior", async function() {
            const uupsBox = await ethers.getContractAt("BoxUUPS", await uupsProxy.getAddress());
            const transparentBox = await ethers.getContractAt("BoxTransparent", await transparentProxy.getAddress());
            
            // Test initial state
            expect(await uupsBox.retrieve()).to.equal(0);
            expect(await transparentBox.retrieve()).to.equal(0);
            expect(await uupsBox.version()).to.equal(1);
            expect(await transparentBox.version()).to.equal(1);
            
            // Test storage operations
            await uupsBox.store(42);
            await transparentBox.store(42);
            
            expect(await uupsBox.retrieve()).to.equal(42);
            expect(await transparentBox.retrieve()).to.equal(42);
        });
        
        it("Should compare function call gas costs", async function() {
            const uupsBox = await ethers.getContractAt("BoxUUPS", await uupsProxy.getAddress());
            const transparentBox = await ethers.getContractAt("BoxTransparent", await transparentProxy.getAddress());
            
            // Compare gas costs for function calls
            const uupsTx = await uupsBox.store(100);
            const transparentTx = await transparentBox.store(100);
            
            const uupsReceipt = await uupsTx.wait();
            const transparentReceipt = await transparentTx.wait();
            
            console.log("\\n=== Function Call Gas Costs ===");
            console.log(`UUPS store(): ${uupsReceipt.gasUsed}`);
            console.log(`Transparent store(): ${transparentReceipt.gasUsed}`);
            
            // UUPS should be more gas efficient for function calls
            expect(Number(uupsReceipt.gasUsed)).to.be.lessThan(Number(transparentReceipt.gasUsed));
        });
    });
    
    describe("Upgrade Mechanisms", function() {
        it("Should upgrade UUPS proxy correctly", async function() {
            const uupsBox = await ethers.getContractAt("BoxUUPS", await uupsProxy.getAddress());
            
            // Store initial value
            await uupsBox.store(123);
            expect(await uupsBox.retrieve()).to.equal(123);
            expect(await uupsBox.version()).to.equal(1);
            
            // Upgrade to V2
            const initializeV2Calldata = boxUUPSV2.interface.encodeFunctionData("initializeV2", []);
            await uupsBox.upgradeToAndCall(await boxUUPSV2.getAddress(), initializeV2Calldata);
            
            // Verify upgrade
            const uupsBoxV2 = await ethers.getContractAt("BoxUUPSV2", await uupsProxy.getAddress());
            expect(await uupsBoxV2.retrieve()).to.equal(123); // Storage preserved
            expect(await uupsBoxV2.version()).to.equal(2);
            expect(await uupsBoxV2.getTotalOperations()).to.equal(0); // V2 storage initialized
            
            // Test new V2 functionality
            await uupsBoxV2.increment();
            expect(await uupsBoxV2.retrieve()).to.equal(124);
            expect(await uupsBoxV2.getTotalOperations()).to.equal(1);
        });
        
        it("Should upgrade Transparent proxy correctly", async function() {
            const transparentBox = await ethers.getContractAt("BoxTransparent", await transparentProxy.getAddress());
            
            // Store initial value
            await transparentBox.store(456);
            expect(await transparentBox.retrieve()).to.equal(456);
            expect(await transparentBox.version()).to.equal(1);
            
            // Upgrade to V2 through ProxyAdmin
            const initializeV2Calldata = boxTransparentV2.interface.encodeFunctionData("initializeV2", []);
            await proxyAdmin.upgradeAndCall(
                await transparentProxy.getAddress(),
                await boxTransparentV2.getAddress(),
                initializeV2Calldata
            );
            
            // Verify upgrade
            const transparentBoxV2 = await ethers.getContractAt("BoxTransparentV2", await transparentProxy.getAddress());
            expect(await transparentBoxV2.retrieve()).to.equal(456); // Storage preserved
            expect(await transparentBoxV2.version()).to.equal(2);
            expect(await transparentBoxV2.getTotalOperations()).to.equal(0); // V2 storage initialized
            
            // Test new V2 functionality
            await transparentBoxV2.increment();
            expect(await transparentBoxV2.retrieve()).to.equal(457);
            expect(await transparentBoxV2.getTotalOperations()).to.equal(1);
        });
        
        it("Should prevent unauthorized upgrades", async function() {
            const uupsBox = await ethers.getContractAt("BoxUUPS", await uupsProxy.getAddress());
            const transparentBox = await ethers.getContractAt("BoxTransparent", await transparentProxy.getAddress());
            
            // UUPS: Only owner can upgrade
            await expect(
                uupsBox.connect(user).upgradeToAndCall(await boxUUPSV2.getAddress(), "0x")
            ).to.be.revertedWithCustomError(uupsBox, "OwnableUnauthorizedAccount");
            
            // Transparent: Only ProxyAdmin owner can upgrade
            await expect(
                proxyAdmin.connect(user).upgrade(await transparentProxy.getAddress(), await boxTransparentV2.getAddress())
            ).to.be.revertedWithCustomError(proxyAdmin, "OwnableUnauthorizedAccount");
        });
    });
    
    describe("Administrative Control", function() {
        it("Should demonstrate different admin patterns", async function() {
            const uupsBox = await ethers.getContractAt("BoxUUPS", await uupsProxy.getAddress());
            const transparentBox = await ethers.getContractAt("BoxTransparent", await transparentProxy.getAddress());
            
            console.log("\\n=== Administrative Control Patterns ===");
            
            // UUPS: Direct ownership of proxy implementation
            console.log(`UUPS Proxy Owner: ${await uupsBox.owner()}`);
            console.log(`UUPS Implementation: ${await uupsBox.getImplementation()}`);
            
            // Transparent: Separate ProxyAdmin contract
            console.log(`Transparent Proxy Admin: ${await proxyAdmin.getAddress()}`);
            console.log(`ProxyAdmin Owner: ${await proxyAdmin.owner()}`);
            console.log(`Transparent Implementation: ${await proxyAdmin.getProxyImplementation(await transparentProxy.getAddress())}`);
            
            // Verify admin separation in transparent proxy
            // Regular users can call implementation functions
            await transparentBox.connect(user).store(789);
            expect(await transparentBox.retrieve()).to.equal(789);
            
            // But admin can't call implementation functions (would call admin functions instead)
            // This is a key feature of transparent proxy pattern
        });
        
        it("Should demonstrate selector clash prevention", async function() {
            const transparentBox = await ethers.getContractAt("BoxTransparent", await transparentProxy.getAddress());
            
            // In transparent proxy, admin calls get routed to admin functions
            // User calls get routed to implementation functions
            // This prevents selector clashes
            
            // User can call implementation functions
            await transparentBox.connect(user).store(999);
            expect(await transparentBox.connect(user).retrieve()).to.equal(999);
            
            // Admin calls to admin functions work differently
            // (This is handled internally by the proxy)
        });
    });
    
    describe("Security Considerations", function() {
        it("Should verify initialization protection", async function() {
            const uupsBox = await ethers.getContractAt("BoxUUPS", await uupsProxy.getAddress());
            const transparentBox = await ethers.getContractAt("BoxTransparent", await transparentProxy.getAddress());
            
            // Cannot initialize again
            await expect(
                uupsBox.initialize(user.address)
            ).to.be.revertedWithCustomError(uupsBox, "InvalidInitialization");
            
            await expect(
                transparentBox.initialize(user.address)
            ).to.be.revertedWithCustomError(transparentBox, "InvalidInitialization");
        });
        
        it("Should verify implementation contract protection", async function() {
            // Implementation contracts should be disabled for initialization
            await expect(
                boxUUPS.initialize(owner.address)
            ).to.be.revertedWithCustomError(boxUUPS, "InvalidInitialization");
            
            await expect(
                boxTransparent.initialize(owner.address)
            ).to.be.revertedWithCustomError(boxTransparent, "InvalidInitialization");
        });
    });
    
    describe("Upgrade Patterns Summary", function() {
        it("Should summarize key differences", function() {
            console.log("\\n=== UUPS vs Transparent Proxy Summary ===");
            
            console.log("\\nUUPS Advantages:");
            console.log("- Lower gas costs for deployment and function calls");
            console.log("- Simpler architecture (no ProxyAdmin)");
            console.log("- Implementation controls upgrade logic");
            console.log("- More flexible upgrade authorization");
            
            console.log("\\nTransparent Proxy Advantages:");
            console.log("- Automatic selector clash prevention");
            console.log("- Clear admin/user function separation");
            console.log("- Battle-tested pattern");
            console.log("- Admin can't accidentally call implementation functions");
            
            console.log("\\nUse UUPS when:");
            console.log("- Gas efficiency is important");
            console.log("- You want implementation-controlled upgrades");
            console.log("- You need flexible upgrade patterns");
            
            console.log("\\nUse Transparent Proxy when:");
            console.log("- You want maximum safety against selector clashes");
            console.log("- You prefer clear admin/user separation");
            console.log("- You're using existing transparent proxy infrastructure");
        });
    });
});