# D 1 Milhão - Discord Bot

A Discord bot that runs a weekly game where players roll numbers between 0 and 1,000,000. The highest roll wins each week, and rolling exactly 1,000,000 makes you the eternal champion!

## Game Rules

- 🗓️ **Weekly Game**: Starts every Sunday at 17:00 GMT-3
- 🎲 **Rolling**: Players use `/d1m` once per week to generate a random number (0-1,000,000)
- 🏆 **Winner**: The player with the highest number wins the week
- 👑 **Eternal Champion**: If someone rolls exactly 1,000,000, the game ends forever and they become the eternal champion

## Features

- ✅ Player registration system
- 🎲 One roll per player per week with validation
- 📊 Real-time leaderboards and statistics
- ⏰ Automatic weekly game scheduling
- 🏆 Automatic winner announcements
- 📜 Historical winner tracking
- 🔒 Admin commands for game management
- 💾 SQLite database for persistent storage

## Commands

### Player Commands
- `/register` - Register to play D 1 Milhão
- `/d1m` - Roll your number for this week
- `/status` - Check game status and your stats
- `/leaderboard` - View current week rankings
- `/history` - View past weekly winners

### Admin Commands
- `/announce-winner` - Manually announce the week's winner (requires Administrator permission)

## Setup Instructions

### Prerequisites

- Node.js 18 or higher
- npm or yarn
- A Discord bot token

### 1. Create a Discord Bot

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application" and give it a name
3. Go to the "Bot" section and click "Add Bot"
4. Under "Privileged Gateway Intents", enable:
   - Server Members Intent (optional, for better username caching)
   - Message Content Intent (optional)
5. Copy your bot token (you'll need this later)
6. Go to the "OAuth2" section, then "URL Generator"
7. Select scopes: `bot` and `applications.commands`
8. Select bot permissions: `Send Messages`, `Embed Links`, `Use Slash Commands`
9. Copy the generated URL and use it to invite the bot to your server

### 2. Get Your IDs

1. Enable Developer Mode in Discord (Settings → Advanced → Developer Mode)
2. Copy your **Client ID** from the Discord Developer Portal (OAuth2 section)
3. Right-click your server and select "Copy ID" for **Guild ID**
4. Right-click the channel where announcements should be posted and "Copy ID" for **Channel ID**

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env` and fill in your values:

```env
DISCORD_TOKEN=your_bot_token_here
CLIENT_ID=your_client_id_here
GUILD_ID=your_guild_id_here
ANNOUNCEMENT_CHANNEL_ID=your_announcement_channel_id_here

# Game Configuration (optional, defaults shown)
GAME_DAY=0
GAME_HOUR=17
GAME_MINUTE=0
GAME_TIMEZONE=America/Sao_Paulo
```

### 5. Deploy Slash Commands

```bash
npm run deploy-commands
```

This registers all slash commands with Discord. Run this again if you modify any commands.

### 6. Build and Run

**Development mode:**
```bash
npm run dev
```

**Production mode:**
```bash
npm run build
npm start
```

## Project Structure

```
discord-d1m/
├── src/
│   ├── commands/           # Slash command implementations
│   │   ├── register.ts     # Player registration
│   │   ├── d1m.ts          # Roll command
│   │   ├── status.ts       # Game status
│   │   ├── leaderboard.ts  # Current week rankings
│   │   ├── announce-winner.ts  # Admin winner announcement
│   │   └── history.ts      # Past winners
│   ├── database.ts         # Database layer (SQLite)
│   ├── utils.ts            # Utility functions
│   ├── index.ts            # Main bot file
│   └── deploy-commands.ts  # Command deployment script
├── .env                    # Environment variables (create from .env.example)
├── .env.example            # Environment variables template
├── package.json
├── tsconfig.json
└── README.md
```

## Database Schema

The bot uses SQLite with the following tables:

- **players**: Registered players
- **rolls**: All weekly rolls
- **game_state**: Current game status and eternal champion
- **weekly_winners**: Historical weekly winners

Data is stored in `game.db` (automatically created on first run).

## How It Works

### Weekly Cycle

1. **Sunday 17:00 GMT-3**: Bot announces new week in the configured channel
2. **Throughout the week**: Players use `/d1m` to roll their numbers (once per week)
3. **Automatic announcement**: When all players have rolled, the winner is announced automatically
4. **Manual announcement**: Admins can use `/announce-winner` to announce results anytime

### Eternal Champion

If any player rolls exactly **1,000,000**:
- They are immediately announced as the eternal champion
- The game ends permanently
- All future rounds are disabled
- The champion's name and roll are stored forever

## Customization

### Change Game Time

Edit the `.env` file:
- `GAME_DAY`: Day of week (0=Sunday, 1=Monday, etc.)
- `GAME_HOUR`: Hour in 24h format
- `GAME_MINUTE`: Minute
- `GAME_TIMEZONE`: Timezone (see [tz database](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones))

### Add More Commands

1. Create a new file in `src/commands/`
2. Export `data` (SlashCommandBuilder) and `execute` function
3. Import and register in `src/index.ts`
4. Run `npm run deploy-commands` to update Discord

## Troubleshooting

### Commands not appearing
- Make sure you ran `npm run deploy-commands`
- Guild commands update instantly, global commands take up to 1 hour
- Try using `GUILD_ID` in `.env` for faster testing

### Bot not responding
- Check the bot has proper permissions in your server
- Verify the bot token is correct in `.env`
- Check console logs for errors

### Database issues
- Delete `game.db` to reset (you'll lose all data)
- Make sure the bot has write permissions in its directory

## License

MIT License - feel free to modify and use for your own Discord server!

## Contributing

Contributions are welcome! Please feel free to submit pull requests or open issues.

---

**Enjoy the game! May the odds be ever in your favor!** 🎲
