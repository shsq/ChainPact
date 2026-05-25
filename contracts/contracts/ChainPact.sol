// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ChainPact {
    enum State { Draft, Active, Completed, Voided }

    struct Pact {
        address[] parties;
        string title;
        string terms;
        uint256 expiresAt;
        State state;
        uint256 sigCount;
        uint256 createdAt;
    }

    Pact[] public pacts;
    mapping(uint256 => mapping(address => bool)) public hasSigned;
    mapping(uint256 => bool) public isParty;
    mapping(address => uint256[]) private myPacts;

    function create(address[] calldata parties, string calldata title, string calldata terms, uint256 durationDays) external returns (uint256) {
        require(parties.length >= 2, "Min 2 parties");
        uint256 id = pacts.length;
        pacts.push(Pact(parties, title, terms, block.timestamp + durationDays * 1 days, State.Draft, 0, block.timestamp));
        for (uint256 i = 0; i < parties.length; i++) {
            myPacts[parties[i]].push(id);
        }
        return id;
    }

    function sign(uint256 id) external {
        Pact storage p = pacts[id];
        require(p.state == State.Draft, "Not draft");
        require(block.timestamp < p.expiresAt, "Expired");
        bool isAParty = false;
        for (uint256 i = 0; i < p.parties.length; i++) {
            if (p.parties[i] == msg.sender) { isAParty = true; break; }
        }
        require(isAParty, "Not a party");
        require(!hasSigned[id][msg.sender], "Already signed");
        hasSigned[id][msg.sender] = true;
        p.sigCount++;
        if (p.sigCount == p.parties.length) p.state = State.Active;
    }

    function complete(uint256 id) external {
        Pact storage p = pacts[id];
        require(p.state == State.Active, "Not active");
        bool isAParty = false;
        for (uint256 i = 0; i < p.parties.length; i++) {
            if (p.parties[i] == msg.sender) { isAParty = true; break; }
        }
        require(isAParty, "Not a party");
        p.state = State.Completed;
    }

    function void_(uint256 id) external {
        Pact storage p = pacts[id];
        require(p.state == State.Draft || p.state == State.Active, "Cannot void");
        require(p.parties[0] == msg.sender, "Only creator");
        p.state = State.Voided;
    }

    function getPact(uint256 id) external view returns (Pact memory) { return pacts[id]; }
    function getMyPacts() external view returns (uint256[] memory) { return myPacts[msg.sender]; }
    function totalPacts() external view returns (uint256) { return pacts.length; }
}
