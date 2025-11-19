import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import GameDatabase from '../database';

export const data = new SlashCommandBuilder()
  .setName('register')
  .setDescription('Register to play D 1 Milhão');

export async function execute(interaction: ChatInputCommandInteraction, db: GameDatabase) {
  const userId = interaction.user.id;
  const username = interaction.user.username;

  // Check if game is still active
  if (!db.isGameActive()) {
    const gameState = db.getGameState();
    return interaction.reply({
      content: `❌ The game has ended! **${gameState.eternalChampionUsername}** is the eternal champion with a roll of **${gameState.championRollValue?.toLocaleString()}**!`,
      ephemeral: true
    });
  }

  // Check if already registered
  if (db.isPlayerRegistered(userId)) {
    return interaction.reply({
      content: '⚠️ You are already registered for D 1 Milhão!',
      ephemeral: true
    });
  }

  // Register the player
  const success = db.registerPlayer(userId, username);

  if (success) {
    await interaction.reply({
      content: `✅ Welcome to **D 1 Milhão**, ${username}!\n\nYou can now use \`/d1m\` once per week to roll your number.\nThe weekly game starts every **Sunday at 17:00 GMT-3**.\n\n🎯 Goal: Roll the highest number to win the week!\n🏆 Roll exactly **1,000,000** to become the eternal champion!`,
      ephemeral: true
    });
  } else {
    await interaction.reply({
      content: '❌ Registration failed. Please try again.',
      ephemeral: true
    });
  }
}
