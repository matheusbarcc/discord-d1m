import initSqlJs, { Database } from 'sql.js';
import * as fs from 'fs';
import * as path from 'path';

export interface Player {
  userId: string;
  username: string;
  registeredAt: number;
}

export interface Roll {
  id: number;
  userId: string;
  weekId: string;
  value: number;
  rolledAt: number;
}

export interface GameState {
  id: number;
  isGameActive: number;
  eternalChampionId: string | null;
  eternalChampionUsername: string | null;
  championRollValue: number | null;
  championDate: number | null;
}

export interface WeeklyWinner {
  id: number;
  weekId: string;
  userId: string;
  username: string;
  rollValue: number;
  wonAt: number;
}

class GameDatabase {
  private db!: Database;
  private dbPath: string;
  private initialized: boolean = false;

  constructor(dbPath: string = 'game.db') {
    this.dbPath = dbPath;
  }

  async init() {
    if (this.initialized) return;

    const SQL = await initSqlJs();

    // Load existing database or create new one
    if (fs.existsSync(this.dbPath)) {
      const buffer = fs.readFileSync(this.dbPath);
      this.db = new SQL.Database(buffer);
    } else {
      this.db = new SQL.Database();
    }

    this.initDatabase();
    this.save();
    this.initialized = true;
  }

  private initDatabase() {
    // Create players table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS players (
        userId TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        registeredAt INTEGER NOT NULL
      )
    `);

    // Create rolls table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS rolls (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId TEXT NOT NULL,
        weekId TEXT NOT NULL,
        value INTEGER NOT NULL,
        rolledAt INTEGER NOT NULL,
        UNIQUE(userId, weekId),
        FOREIGN KEY(userId) REFERENCES players(userId)
      )
    `);

    // Create game state table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS game_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        isGameActive INTEGER NOT NULL DEFAULT 1,
        eternalChampionId TEXT,
        eternalChampionUsername TEXT,
        championRollValue INTEGER,
        championDate INTEGER
      )
    `);

    // Create weekly winners table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS weekly_winners (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        weekId TEXT NOT NULL UNIQUE,
        userId TEXT NOT NULL,
        username TEXT NOT NULL,
        rollValue INTEGER NOT NULL,
        wonAt INTEGER NOT NULL,
        FOREIGN KEY(userId) REFERENCES players(userId)
      )
    `);

    // Initialize game state if not exists
    this.db.run('INSERT OR IGNORE INTO game_state (id, isGameActive) VALUES (1, 1)');
  }

  private save() {
    const data = this.db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(this.dbPath, buffer);
  }

  // Player operations
  registerPlayer(userId: string, username: string): boolean {
    try {
      this.db.run('INSERT INTO players (userId, username, registeredAt) VALUES (?, ?, ?)', [userId, username, Date.now()]);
      this.save();
      return true;
    } catch (error) {
      return false; // Player already registered
    }
  }

  isPlayerRegistered(userId: string): boolean {
    const result = this.db.exec('SELECT userId FROM players WHERE userId = ?', [userId]);
    return result.length > 0 && result[0].values.length > 0;
  }

  getAllPlayers(): Player[] {
    const result = this.db.exec('SELECT * FROM players');
    if (result.length === 0) return [];

    const players: Player[] = [];
    const columns = result[0].columns;
    const values = result[0].values;

    for (const row of values) {
      players.push({
        userId: row[columns.indexOf('userId')] as string,
        username: row[columns.indexOf('username')] as string,
        registeredAt: row[columns.indexOf('registeredAt')] as number,
      });
    }

    return players;
  }

  getPlayerCount(): number {
    const result = this.db.exec('SELECT COUNT(*) as count FROM players');
    if (result.length === 0) return 0;
    return result[0].values[0][0] as number;
  }

  // Roll operations
  addRoll(userId: string, weekId: string, value: number): boolean {
    try {
      this.db.run('INSERT INTO rolls (userId, weekId, value, rolledAt) VALUES (?, ?, ?, ?)', [userId, weekId, value, Date.now()]);
      this.save();
      return true;
    } catch (error) {
      return false; // Player already rolled this week
    }
  }

  hasPlayerRolledThisWeek(userId: string, weekId: string): boolean {
    const result = this.db.exec('SELECT id FROM rolls WHERE userId = ? AND weekId = ?', [userId, weekId]);
    return result.length > 0 && result[0].values.length > 0;
  }

  getPlayerRollForWeek(userId: string, weekId: string): Roll | undefined {
    const result = this.db.exec('SELECT * FROM rolls WHERE userId = ? AND weekId = ?', [userId, weekId]);
    if (result.length === 0 || result[0].values.length === 0) return undefined;

    const columns = result[0].columns;
    const row = result[0].values[0];

    return {
      id: row[columns.indexOf('id')] as number,
      userId: row[columns.indexOf('userId')] as string,
      weekId: row[columns.indexOf('weekId')] as string,
      value: row[columns.indexOf('value')] as number,
      rolledAt: row[columns.indexOf('rolledAt')] as number,
    };
  }

  getRollsForWeek(weekId: string): Roll[] {
    const result = this.db.exec('SELECT * FROM rolls WHERE weekId = ? ORDER BY value DESC', [weekId]);
    if (result.length === 0) return [];

    const rolls: Roll[] = [];
    const columns = result[0].columns;
    const values = result[0].values;

    for (const row of values) {
      rolls.push({
        id: row[columns.indexOf('id')] as number,
        userId: row[columns.indexOf('userId')] as string,
        weekId: row[columns.indexOf('weekId')] as string,
        value: row[columns.indexOf('value')] as number,
        rolledAt: row[columns.indexOf('rolledAt')] as number,
      });
    }

    return rolls;
  }

  getRollCountForWeek(weekId: string): number {
    const result = this.db.exec('SELECT COUNT(*) as count FROM rolls WHERE weekId = ?', [weekId]);
    if (result.length === 0) return 0;
    return result[0].values[0][0] as number;
  }

  // Game state operations
  getGameState(): GameState {
    const result = this.db.exec('SELECT * FROM game_state WHERE id = 1');
    if (result.length === 0 || result[0].values.length === 0) {
      // Return default state if not found
      return {
        id: 1,
        isGameActive: 1,
        eternalChampionId: null,
        eternalChampionUsername: null,
        championRollValue: null,
        championDate: null,
      };
    }

    const columns = result[0].columns;
    const row = result[0].values[0];

    return {
      id: row[columns.indexOf('id')] as number,
      isGameActive: row[columns.indexOf('isGameActive')] as number,
      eternalChampionId: row[columns.indexOf('eternalChampionId')] as string | null,
      eternalChampionUsername: row[columns.indexOf('eternalChampionUsername')] as string | null,
      championRollValue: row[columns.indexOf('championRollValue')] as number | null,
      championDate: row[columns.indexOf('championDate')] as number | null,
    };
  }

  setEternalChampion(userId: string, username: string, rollValue: number): void {
    this.db.run(`
      UPDATE game_state
      SET isGameActive = 0,
          eternalChampionId = ?,
          eternalChampionUsername = ?,
          championRollValue = ?,
          championDate = ?
      WHERE id = 1
    `, [userId, username, rollValue, Date.now()]);
    this.save();
  }

  isGameActive(): boolean {
    const state = this.getGameState();
    return state.isGameActive === 1;
  }

  // Weekly winner operations
  addWeeklyWinner(weekId: string, userId: string, username: string, rollValue: number): boolean {
    try {
      this.db.run(`
        INSERT INTO weekly_winners (weekId, userId, username, rollValue, wonAt)
        VALUES (?, ?, ?, ?, ?)
      `, [weekId, userId, username, rollValue, Date.now()]);
      this.save();
      return true;
    } catch (error) {
      return false; // Week already has a winner
    }
  }

  getWeeklyWinner(weekId: string): WeeklyWinner | undefined {
    const result = this.db.exec('SELECT * FROM weekly_winners WHERE weekId = ?', [weekId]);
    if (result.length === 0 || result[0].values.length === 0) return undefined;

    const columns = result[0].columns;
    const row = result[0].values[0];

    return {
      id: row[columns.indexOf('id')] as number,
      weekId: row[columns.indexOf('weekId')] as string,
      userId: row[columns.indexOf('userId')] as string,
      username: row[columns.indexOf('username')] as string,
      rollValue: row[columns.indexOf('rollValue')] as number,
      wonAt: row[columns.indexOf('wonAt')] as number,
    };
  }

  getAllWeeklyWinners(): WeeklyWinner[] {
    const result = this.db.exec('SELECT * FROM weekly_winners ORDER BY wonAt DESC');
    if (result.length === 0) return [];

    const winners: WeeklyWinner[] = [];
    const columns = result[0].columns;
    const values = result[0].values;

    for (const row of values) {
      winners.push({
        id: row[columns.indexOf('id')] as number,
        weekId: row[columns.indexOf('weekId')] as string,
        userId: row[columns.indexOf('userId')] as string,
        username: row[columns.indexOf('username')] as string,
        rollValue: row[columns.indexOf('rollValue')] as number,
        wonAt: row[columns.indexOf('wonAt')] as number,
      });
    }

    return winners;
  }

  close() {
    this.save();
    this.db.close();
  }
}

export default GameDatabase;
