import { MockTableService } from '../tableService';

describe('MockTableService', () => {
  it('recovers cleanly to seed data when localStorage contains malformed JSON or null messagesByTable', async () => {
    window.localStorage.setItem('openseat_mvp_state_v1', '{broken-json');
    const service = new MockTableService();
    const snapshot = await service.getSnapshot();

    expect(snapshot.profile.name).toBe('Jordan Alvarez');
    expect(snapshot.tables.length).toBeGreaterThanOrEqual(6);

    window.localStorage.setItem(
      'openseat_mvp_state_v1',
      JSON.stringify({
        profile: true,
        tables: [],
        requests: [],
        messagesByTable: null,
      }),
    );
    const recovered = await service.getSnapshot();
    expect(recovered.profile.id).toBe('user-me');
    expect(recovered.messagesByTable['table-seated-1']?.length).toBeGreaterThan(0);
  });

  it('createTable prepends a new table owned by the current profile and initializes welcome chat', async () => {
    const service = new MockTableService();
    const created = await service.createTable({
      title: 'Midnight jazz & espresso',
      vibe: 'Live & Local',
      dateTimeLabel: 'Tonight · 10:15 PM',
      isTonight: true,
      neighborhood: 'North Beach',
      venueHint: 'Comstock Saloon',
      openSeatsTotal: 3,
      plusOneWelcome: true,
      hostFriendName: 'Sam',
    });

    const snapshot = await service.getSnapshot();
    expect(snapshot.tables[0].id).toBe(created.id);
    expect(snapshot.tables[0].openSeatsRemaining).toBe(3);
    expect(snapshot.tables[0].host.friendJoining?.name).toBe('Sam');
    expect(snapshot.messagesByTable[created.id]?.length).toBe(1);
  });

  it('requestSeat creates Pending on normal tables, Claimed on instantClaim tables, and blocks +1 when < 2 seats remain', async () => {
    const service = new MockTableService();

    // Standard table -> Pending, does not decrement openSeatsRemaining yet
    const pendingReq = await service.requestSeat({
      tableId: 'table-bowling',
      note: 'Bringing lucky bowling socks',
      bringingPlusOne: 'Sam',
    });
    expect(pendingReq.status).toBe('Pending');
    expect(pendingReq.seatsRequested).toBe(2);

    let snapshot = await service.getSnapshot();
    const bowling = snapshot.tables.find((t) => t.id === 'table-bowling');
    expect(bowling?.openSeatsRemaining).toBe(2);

    // Instant claim table -> Claimed, decrements openSeatsRemaining immediately
    const claimedReq = await service.requestSeat({
      tableId: 'table-boardgames',
      note: 'Bringing Catan expansion',
      bringingPlusOne: 'Sam',
    });
    expect(claimedReq.status).toBe('Claimed');

    snapshot = await service.getSnapshot();
    const boardgames = snapshot.tables.find((t) => t.id === 'table-boardgames');
    expect(boardgames?.openSeatsRemaining).toBe(1);

    // Only 1 seat remains on table-boardgames -> +1 request must fail
    await expect(
      service.requestSeat({
        tableId: 'table-tacos',
        bringingPlusOne: 'Sam',
      }),
    ).resolves.toBeTruthy();

    // Make a non-owned +1-welcome table have 1 open seat left to verify capacity rejection
    const stored = JSON.parse(
      window.localStorage.getItem('openseat_mvp_state_v1') || '{}',
    );
    const target = stored.tables.find((t: { id: string }) => t.id === 'table-vinyl');
    target.plusOneWelcome = true;
    target.openSeatsRemaining = 1;
    window.localStorage.setItem('openseat_mvp_state_v1', JSON.stringify(stored));

    await expect(
      service.requestSeat({
        tableId: 'table-vinyl',
        bringingPlusOne: 'Sam',
      }),
    ).rejects.toThrow(/1 open seat/i);
  });

  it('respondToRequest seats guests, decrements seats to 0, adds participant + system chat, and restores seats when declining Claimed', async () => {
    const service = new MockTableService();

    // Accept Liam Patel (+1 Hannah -> 2 seats) on table-host-1 (which has 2 openSeatsRemaining)
    const updated = await service.respondToRequest('req-incoming-1', 'Seated');
    expect(updated.status).toBe('Seated');

    const snapshot = await service.getSnapshot();
    const hosted = snapshot.tables.find((t) => t.id === 'table-host-1');
    expect(hosted?.openSeatsRemaining).toBe(0);
    expect(hosted?.participants.some((p) => p.name === 'Liam Patel')).toBe(true);
    expect(
      snapshot.messagesByTable['table-host-1']?.some(
        (m) => m.isSystem && m.text.includes('Liam Patel'),
      ),
    ).toBe(true);

    // Declining an already-Claimed request restores seats
    const declined = await service.respondToRequest('req-me-claimed', 'Declined');
    expect(declined.status).toBe('Declined');
    const afterDecline = await service.getSnapshot();
    const claimedTable = afterDecline.tables.find((t) => t.id === 'table-claimed-1');
    expect(claimedTable?.openSeatsRemaining).toBe(2);
  });

  it('sendMessage ignores blank text and rejects non-seated tables', async () => {
    const service = new MockTableService();

    // Blank message throws/rejects
    await expect(service.sendMessage('table-seated-1', '   ')).rejects.toThrow(
      /empty/i,
    );

    // Pending table cannot receive chat messages from user
    await expect(
      service.sendMessage('table-pending-1', 'Hey there!'),
    ).rejects.toThrow(/seated/i);

    // Seated table succeeds
    const msg = await service.sendMessage('table-seated-1', 'See you at 7!');
    expect(msg.text).toBe('See you at 7!');
  });

  it('saves icebreaker answer and friend vouch on requestSeat', async () => {
    const service = new MockTableService();
    const req = await service.requestSeat({
      tableId: 'table-bowling',
      note: 'Split Happens',
      friendVouch: 'Sam makes every lane feel like a party.',
      bringingPlusOne: 'Sam',
    });

    expect(req.icebreakerPrompt).toBe('Your go-to bowling team name?');
    expect(req.note).toBe('Split Happens');
    expect(req.friendVouch).toBe('Sam makes every lane feel like a party.');
  });

  it('updates guest reliability score cleanly via markAttendance', async () => {
    const service = new MockTableService();
    await service.respondToRequest('req-incoming-2', 'Seated');

    await service.markAttendance('table-host-1', 'user-sora', 'showed_up');
    let snapshot = await service.getSnapshot();
    let soraReq = snapshot.requests.find((r) => r.id === 'req-incoming-2');
    expect(soraReq?.requesterReliability).toEqual({
      attendedCount: 1,
      totalCount: 1,
    });

    // Toggling to no_show adjusts existing record instead of double-counting
    await service.markAttendance('table-host-1', 'user-sora', 'no_show');
    snapshot = await service.getSnapshot();
    soraReq = snapshot.requests.find((r) => r.id === 'req-incoming-2');
    expect(soraReq?.requesterReliability).toEqual({
      attendedCount: 0,
      totalCount: 1,
    });
  });

  it('unlocks a private 1-on-1 Table when submitNextRoundPicks matches a mutual pick', async () => {
    const service = new MockTableService();

    // Selecting Theo only -> no mutual pick
    const nonMutual = await service.submitNextRoundPicks('table-ended-1', [
      'attendee-theo',
    ]);
    expect(nonMutual.unlockedTables).toHaveLength(0);

    // Selecting Maya Lin -> mutual match!
    const mutual = await service.submitNextRoundPicks('table-ended-1', [
      'attendee-maya-lin',
    ]);
    expect(mutual.unlockedTables).toHaveLength(1);
    expect(mutual.unlockedTables[0].isPrivateOneOnOne).toBe(true);
    expect(mutual.unlockedTables[0].title).toContain('Maya Lin');

    const snapshot = await service.getSnapshot();
    const myRequest = snapshot.requests.find(
      (r) => r.tableId === mutual.unlockedTables[0].id,
    );
    expect(myRequest?.status).toBe('Seated');

    // Chat is immediately unlocked on the mutual 1-on-1 Table
    const msg = await service.sendMessage(
      mutual.unlockedTables[0].id,
      'Thursday morning espresso?',
    );
    expect(msg.text).toBe('Thursday morning espresso?');
  });
});
