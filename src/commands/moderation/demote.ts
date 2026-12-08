import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { UltimateClient } from '../../client';
import { getStaffConfig, staffLog } from '../../systems/staff/permissions';

export default {
 data: new SlashCommandBuilder().setName('demote').setDescription('Demote a staff member').addUserOption(o=>o.setName('user').setDescription('Staff member').setRequired(true)),
 async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
  const cfg=await getStaffConfig(interaction,client); if(!cfg) return;
  if(!cfg.staffRoleId) return interaction.reply({content:'Set the staff role in the dashboard first.',ephemeral:true});
  const target=await interaction.guild!.members.fetch(interaction.options.getUser('user',true).id);
  if(!target.roles.cache.has(cfg.staffRoleId)) return interaction.reply({content:'That member does not have the configured staff role.',ephemeral:true});
  await target.roles.remove(cfg.staffRoleId,'Staff demotion');
  await staffLog(interaction,cfg.staffLogChannelId,`⬇️ <@${interaction.user.id}> demoted <@${target.id}>.`);
  await interaction.reply({content:`Demoted <@${target.id}>.`,ephemeral:true});
 }
};
