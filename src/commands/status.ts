import { ChatInputCommandInteraction, SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import GameDatabase from '../database';
import { getCurrentWeekId, formatDate } from '../utils';

export const data = new SlashCommandBuilder()
  .setName('status')
  .setDescription('Check the current game status and your stats');

export async function execute(interaction: ChatInputCommandInteraction, db: GameDatabase) {
  const userId = interaction.user.id;
  const weekId = getCurrentWeekId();
  const gameState = db.getGameState();

  // Check if game ended
  if (!gameState.isGameActive) {
    const embed = new EmbedBuilder()
      .setColor(0xFFD700)
      .setTitle('🏆 Game Ended - Eternal Champion')
      .setDescription(`The game of D 1 Milhão has concluded!`)
      .addFields(
        { name: '👑 Eternal Champion', value: gameState.eternalChampionUsername || 'Unknown', inline: true },
        { name: '🎲 Winning Roll', value: gameState.championRollValue?.toLocaleString() || 'N/A', inline: true },
        { name: '📅 Date', value: formatDate(gameState.championDate!), inline: false }
      )
      .setTimestamp();

    return interaction.reply({ embeds: [embed], ephemeral: true });
  }

  // Active game status
  const totalPlayers = db.getPlayerCount();
  const rollsThisWeek = db.getRollCountForWeek(weekId);
  const isRegistered = db.isPlayerRegistered(userId);
  const hasRolled = db.hasPlayerRolledThisWeek(userId, weekId);

  const embed = new EmbedBuilder()
    .setColor(0x5865F2)
    .setTitle('📊 D 1 Milhão - Game Status')
    .setDescription(`Current week: **${weekId}**`)
    .addFields(
      { name: '👥 Total Players', value: totalPlayers.toString(), inline: true },
      { name: '🎲 Rolls This Week', value: `${rollsThisWeek}/${totalPlayers}`, inline: true },
      { name: '⏳ Waiting For', value: `${totalPlayers - rollsThisWeek} players`, inline: true }
    );

  // Add personal status
  if (isRegistered) {
    if (hasRolled) {
      const roll = db.getPlayerRollForWeek(userId, weekId)!;
      embed.addFields({
        name: '🎯 Your Status',
        value: `✅ You rolled **${roll.value.toLocaleString()}** this week`,
        inline: false
      });
    } else {
      embed.addFields({
        name: '🎯 Your Status',
        value: '⚠️ You have not rolled yet this week. Use `/d1m`!',
        inline: false
      });
    }
  } else {
    embed.addFields({
      name: '🎯 Your Status',
      value: '❌ You are not registered. Use `/register` to join!',
      inline: false
    });
  }

  embed.setTimestamp().setFooter({ text: 'Next game: Sunday 17:00 GMT-3' });

  await interaction.reply({ embeds: [embed], ephemeral: true });
}
