import { expect } from "chai";
import hre from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";

const { ethers } = hre;

describe("MyToken", function () {
  // Fixture to deploy the contract
  async function deployMyTokenFixture() {
    const [owner, addr1, addr2] = await ethers.getSigners();

    const MyToken = await ethers.getContractFactory("MyToken");
    const myToken = await MyToken.deploy(owner.address);

    return { myToken, owner, addr1, addr2 };
  }

  const MAX_SUPPLY = ethers.parseEther("1000000"); // 1,000,000 MTK
  const MINT_AMOUNT = ethers.parseEther("1000"); // 1,000 MTK
  const BURN_AMOUNT = ethers.parseEther("500"); // 500 MTK

  describe("Deployment and Initialization", function () {
    it("Should set the correct name, symbol, and decimals", async function () {
      const { myToken } = await loadFixture(deployMyTokenFixture);
      
      expect(await myToken.name()).to.equal("MyToken");
      expect(await myToken.symbol()).to.equal("MTK");
      expect(await myToken.decimals()).to.equal(18);
    });

    it("Should set the correct owner", async function () {
      const { myToken, owner } = await loadFixture(deployMyTokenFixture);
      expect(await myToken.owner()).to.equal(owner.address);
    });

    it("Should have zero initial supply", async function () {
      const { myToken } = await loadFixture(deployMyTokenFixture);
      expect(await myToken.totalSupply()).to.equal(0);
    });

    it("Should set the correct maximum supply", async function () {
      const { myToken } = await loadFixture(deployMyTokenFixture);
      expect(await myToken.cap()).to.equal(MAX_SUPPLY);
    });

    it("Should have correct initial remaining mintable amount", async function () {
      const { myToken } = await loadFixture(deployMyTokenFixture);
      expect(await myToken.remainingMintable()).to.equal(MAX_SUPPLY);
    });

    it("Should not have reached max supply initially", async function () {
      const { myToken } = await loadFixture(deployMyTokenFixture);
      expect(await myToken.isMaxSupplyReached()).to.equal(false);
    });

    it("Should revert if deployed with zero address as owner", async function () {
      const MyToken = await ethers.getContractFactory("MyToken");
      await expect(MyToken.deploy(ethers.ZeroAddress))
        .to.be.revertedWithCustomError(MyToken, "OwnableInvalidOwner");
    });
  });

  describe("Minting Functionality", function () {
    it("Should allow owner to mint tokens", async function () {
      const { myToken, owner, addr1 } = await loadFixture(deployMyTokenFixture);
      
      await expect(myToken.mint(addr1.address, MINT_AMOUNT))
        .to.emit(myToken, "Mint")
        .withArgs(addr1.address, MINT_AMOUNT);

      expect(await myToken.balanceOf(addr1.address)).to.equal(MINT_AMOUNT);
      expect(await myToken.totalSupply()).to.equal(MINT_AMOUNT);
    });

    it("Should increase total supply when minting", async function () {
      const { myToken, addr1 } = await loadFixture(deployMyTokenFixture);
      
      const initialSupply = await myToken.totalSupply();
      await myToken.mint(addr1.address, MINT_AMOUNT);
      
      expect(await myToken.totalSupply()).to.equal(initialSupply + MINT_AMOUNT);
    });

    it("Should not allow non-owner to mint tokens", async function () {
      const { myToken, addr1, addr2 } = await loadFixture(deployMyTokenFixture);
      
      await expect(myToken.connect(addr1).mint(addr2.address, MINT_AMOUNT))
        .to.be.revertedWithCustomError(myToken, "OwnableUnauthorizedAccount");
    });

    it("Should not allow minting beyond max supply", async function () {
      const { myToken, addr1 } = await loadFixture(deployMyTokenFixture);
      
      const exceedAmount = MAX_SUPPLY + ethers.parseEther("1");
      await expect(myToken.mint(addr1.address, exceedAmount))
        .to.be.revertedWithCustomError(myToken, "ExceedsMaxSupply");
    });
  });

  describe("Burning Functionality", function () {
    it("Should allow token holders to burn their tokens", async function () {
      const { myToken, addr1 } = await loadFixture(deployMyTokenFixture);
      
      // First mint some tokens
      await myToken.mint(addr1.address, MINT_AMOUNT);
      
      // Then burn some
      await expect(myToken.connect(addr1).burn(BURN_AMOUNT))
        .to.emit(myToken, "Burn")
        .withArgs(addr1.address, BURN_AMOUNT);

      expect(await myToken.balanceOf(addr1.address)).to.equal(MINT_AMOUNT - BURN_AMOUNT);
    });

    it("Should reduce total supply when burning", async function () {
      const { myToken, addr1 } = await loadFixture(deployMyTokenFixture);
      
      // Mint tokens first
      await myToken.mint(addr1.address, MINT_AMOUNT);
      const supplyAfterMint = await myToken.totalSupply();
      
      // Burn tokens
      await myToken.connect(addr1).burn(BURN_AMOUNT);
      
      expect(await myToken.totalSupply()).to.equal(supplyAfterMint - BURN_AMOUNT);
    });

    it("Should not allow burning more than balance", async function () {
      const { myToken, addr1 } = await loadFixture(deployMyTokenFixture);
      
      // Mint some tokens
      await myToken.mint(addr1.address, BURN_AMOUNT);
      
      // Try to burn more than balance
      const excessAmount = BURN_AMOUNT + ethers.parseEther("1");
      await expect(myToken.connect(addr1).burn(excessAmount))
        .to.be.revertedWithCustomError(myToken, "InsufficientBalance");
    });
  });
});