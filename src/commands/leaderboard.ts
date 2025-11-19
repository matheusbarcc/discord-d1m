import { ChatInputCommandInteraction, SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import GameDatabase from '../database';
import { getCurrentWeekId } from '../utils';

export const data = new SlashCommandBuilder()
  .setName('leaderboard')
  .setDescription('View the current week leaderboard');

export async function execute(interaction: ChatInputCommandInteraction, db: GameDatabase) {
  const weekId = getCurrentWeekId();
  const rolls = db.getRollsForWeek(weekId);

  if (rolls.length === 0) {
    return interaction.reply({
      content: '📊 No rolls yet this week! Be the first to use `/d1m`!',
      ephemeral: true
    });
  }

  const embed = new EmbedBuilder()
    .setColor(0x5865F2)
    .setTitle(`🏆 Week ${weekId} Leaderboard`)
    .setDescription('Current standings for this week')
    .setTimestamp();

  // Add top 10 rolls
  const topRolls = rolls.slice(0, 10);
  let leaderboardText = '';

  topRolls.forEach((roll, index) => {
    const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
    const username = interaction.client.users.cache.get(roll.userId)?.username || 'Unknown';
    leaderboardText += `${medal} **${username}**: ${roll.value.toLocaleString()}\n`;
  });

  embed.addFields({ name: '📊 Rankings', value: leaderboardText, inline: false });

  // Add stats
  const totalPlayers = db.getPlayerCount();
  embed.addFields(
    { name: '🎲 Total Rolls', value: rolls.length.toString(), inline: true },
    { name: '⏳ Pending', value: `${totalPlayers - rolls.length}`, inline: true }
  );

  await interaction.reply({ embeds: [embed], ephemeral: false });
}
