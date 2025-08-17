// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MyToken
 * @dev ERC20 token with minting and burning capabilities
 * Features:
 * - Capped supply of 1,000,000 MTK tokens
 * - Owner-only minting up to the cap
 * - Permissionless burning by token holders
 * - Standard ERC20 functionality
 */
contract MyToken is ERC20, Ownable {
    /// @dev Maximum supply cap: 1,000,000 MTK tokens
    uint256 public constant MAX_SUPPLY = 1_000_000 * 10 ** 18;

    /// @dev Emitted when tokens are minted
    event Mint(address indexed to, uint256 amount);

    /// @dev Emitted when tokens are burned
    event Burn(address indexed from, uint256 amount);

    /// @dev Custom errors for gas efficiency
    error ExceedsMaxSupply(uint256 requested, uint256 available);
    error InsufficientBalance(uint256 requested, uint256 available);
    error ZeroAmount();

    /**
     * @dev Constructor that sets up the token with name, symbol, and initial owner
     * @param initialOwner The address that will own the contract
     */
    constructor(
        address initialOwner
    ) ERC20("MyToken", "MTK") Ownable(initialOwner) {
        // OpenZeppelin's Ownable constructor handles zero address validation
    }

    /**
     * @dev Mints new tokens to the specified address
     * Can only be called by the contract owner
     * Cannot exceed the maximum supply cap
     * @param to The address to mint tokens to
     * @param amount The amount of tokens to mint (in wei)
     */
    function mint(address to, uint256 amount) external onlyOwner {
        if (amount == 0) {
            revert ZeroAmount();
        }

        uint256 newTotalSupply = totalSupply() + amount;
        if (newTotalSupply > MAX_SUPPLY) {
            revert ExceedsMaxSupply(amount, MAX_SUPPLY - totalSupply());
        }

        _mint(to, amount);
        emit Mint(to, amount);
    }

    /**
     * @dev Burns tokens from the caller's balance
     * Any token holder can burn their own tokens
     * @param amount The amount of tokens to burn (in wei)
     */
    function burn(uint256 amount) external {
        if (amount == 0) {
            revert ZeroAmount();
        }

        uint256 balance = balanceOf(msg.sender);
        if (amount > balance) {
            revert InsufficientBalance(amount, balance);
        }

        _burn(msg.sender, amount);
        emit Burn(msg.sender, amount);
    }

    /**
     * @dev Returns the maximum supply cap
     * @return The maximum number of tokens that can ever exist
     */
    function cap() external pure returns (uint256) {
        return MAX_SUPPLY;
    }

    /**
     * @dev Returns the remaining tokens that can be minted
     * @return The number of tokens that can still be minted before reaching the cap
     */
    function remainingMintable() external view returns (uint256) {
        return MAX_SUPPLY - totalSupply();
    }

    /**
     * @dev Checks if the maximum supply has been reached
     * @return True if total supply equals maximum supply
     */
    function isMaxSupplyReached() external view returns (bool) {
        return totalSupply() == MAX_SUPPLY;
    }
}
