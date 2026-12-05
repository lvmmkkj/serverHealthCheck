/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Guild, Role } from "@vencord/discord-types";
import { ChannelStore, GuildMemberCountStore, GuildRoleStore, PermissionsBits } from "@webpack/common";

import { settings } from "./settings";

export type Severity = "critical" | "warning" | "suggestion";

export interface CheckResult {
    id: string;
    title: string;
    severity: Severity;
    passed: boolean;
    detail: string;
    fix: string;
    /** names of the roles/channels that caused the problem */
    items?: string[];
}

export interface HealthReport {
    guild: Guild;
    score: number;
    grade: string;
    results: CheckResult[];
}

const PENALTY: Record<Severity, number> = { critical: 25, warning: 10, suggestion: 3 };

const has = (perms: bigint, bit: bigint) => (perms & bit) === bit;

function dangerousBits() {
    const P = PermissionsBits;
    return [
        ["Administrator", P.ADMINISTRATOR],
        ["Manage Server", P.MANAGE_GUILD],
        ["Manage Roles", P.MANAGE_ROLES],
        ["Manage Channels", P.MANAGE_CHANNELS],
        ["Manage Webhooks", P.MANAGE_WEBHOOKS],
        ["Ban Members", P.BAN_MEMBERS],
        ["Kick Members", P.KICK_MEMBERS],
        ["Manage Messages", P.MANAGE_MESSAGES],
        ["Manage Expressions", P.MANAGE_GUILD_EXPRESSIONS],
        ["Timeout Members", P.MODERATE_MEMBERS]
    ] as const;
}

const dangerousNames = (perms: bigint) => dangerousBits().filter(([, bit]) => has(perms, bit)).map(([name]) => name);
const roleName = (r: Role) => `@${r.name}`;

export function runChecks(guild: Guild): HealthReport {
    const P = PermissionsBits;
    const results: CheckResult[] = [];
    const add = (r: CheckResult) => results.push(r);

    const allRoles = GuildRoleStore.getSortedRoles(guild.id);
    const everyone = allRoles.find(r => r.id === guild.id);
    const roles = allRoles.filter(r => r.id !== guild.id);
    const everyonePerms = everyone?.permissions ?? 0n;
    const memberCount = GuildMemberCountStore.getMemberCount(guild.id) ?? 0;
    const isLarge = memberCount >= settings.store.largeServerThreshold;
    const channels = Object.values(ChannelStore.getMutableGuildChannelsForGuild(guild.id) ?? {}) as any[];
    const textChannels = channels.filter(c => c.type === 0 || c.type === 5);

    // ── @everyone permissions ──
    add({
        id: "everyone-admin",
        title: "@everyone is not an administrator",
        severity: "critical",
        passed: !has(everyonePerms, P.ADMINISTRATOR),
        detail: "Every member, including anyone who joins today, has full control of the server.",
        fix: "Server Settings → Roles → @everyone → turn off Administrator."
    });

    const everyoneDanger = dangerousNames(everyonePerms).filter(n => n !== "Administrator");
    add({
        id: "everyone-dangerous",
        title: "@everyone has no moderation permissions",
        severity: "critical",
        passed: everyoneDanger.length === 0,
        detail: "Any member can use these permissions to delete, ban or change things.",
        fix: "Server Settings → Roles → @everyone → turn these permissions off and give them only to staff roles.",
        items: everyoneDanger
    });

    add({
        id: "everyone-mention",
        title: "@everyone can't ping @everyone",
        severity: "warning",
        passed: !has(everyonePerms, P.MENTION_EVERYONE),
        detail: "Any member can ping the whole server, a common way to spam or raid.",
        fix: "Server Settings → Roles → @everyone → turn off \"Mention @everyone, @here and All Roles\"."
    });

    // ── roles ──
    const adminRoles = roles.filter(r => has(r.permissions, P.ADMINISTRATOR));
    const maxAdmins = settings.store.maxAdminRoles;
    add({
        id: "admin-roles",
        title: `At most ${maxAdmins} administrator roles`,
        severity: "warning",
        passed: adminRoles.length <= maxAdmins,
        detail: `${adminRoles.length} roles have Administrator. Each one is a way to take over the server if an account is hacked.`,
        fix: "Give staff only the permissions they need (ban, kick, manage messages) instead of Administrator.",
        items: adminRoles.map(roleName)
    });

    const adminBots = adminRoles.filter(r => r.managed && r.tags?.bot_id);
    add({
        id: "bot-admin",
        title: "No bots with Administrator",
        severity: "warning",
        passed: adminBots.length === 0,
        detail: "If one of these bots gets hacked or goes rogue, it can delete the whole server.",
        fix: "Edit each bot's role and give it only the permissions it really uses.",
        items: adminBots.map(roleName)
    });

    const mentionableDanger = roles.filter(r => r.mentionable && !r.managed && has(r.permissions, P.ADMINISTRATOR));
    add({
        id: "mentionable-admin",
        title: "Admin roles can't be pinged by everyone",
        severity: "suggestion",
        passed: mentionableDanger.length === 0,
        detail: "Anyone can ping these staff roles, which makes them easy to spam.",
        fix: "Server Settings → Roles → turn off \"Allow anyone to @mention this role\".",
        items: mentionableDanger.map(roleName)
    });

    const pingRoles = roles.filter(r => !has(r.permissions, P.ADMINISTRATOR) && !r.managed && has(r.permissions, P.MENTION_EVERYONE));
    add({
        id: "ping-roles",
        title: "Few roles can ping @everyone",
        severity: "suggestion",
        passed: pingRoles.length <= 3,
        detail: `${pingRoles.length} non-admin roles can ping the whole server.`,
        fix: "Keep \"Mention @everyone\" for announcement staff only.",
        items: pingRoles.map(roleName)
    });

    // ── server settings ──
    add({
        id: "verification",
        title: "Verification level is Medium or higher",
        severity: guild.verificationLevel === 0 ? "critical" : "warning",
        passed: guild.verificationLevel >= 2,
        detail: "Low verification lets brand-new and throwaway accounts talk right away, which makes raids easy.",
        fix: "Server Settings → Safety Setup → Verification Level → Medium (registered for 5+ minutes) or higher."
    });

    add({
        id: "mfa",
        title: "2FA required for moderators",
        severity: "warning",
        passed: guild.mfaLevel === 1,
        detail: "Staff accounts without two-factor authentication are much easier to hack.",
        fix: "Server Settings → Safety Setup → turn on \"Require 2FA for moderator actions\" (the owner needs 2FA on)."
    });

    add({
        id: "content-filter",
        title: "Explicit media filter scans all members",
        severity: guild.explicitContentFilter === 0 ? "warning" : "suggestion",
        passed: guild.explicitContentFilter === 2,
        detail: "Explicit images and videos sent by members are not blocked.",
        fix: "Server Settings → Safety Setup → Explicit image filter → \"Filter messages from all members\"."
    });

    add({
        id: "automod",
        title: "AutoMod is set up",
        severity: "suggestion",
        passed: guild.features.has("AUTO_MODERATION"),
        detail: "AutoMod blocks spam, slurs and mention raids before a moderator has to step in.",
        fix: "Server Settings → Safety Setup → AutoMod → turn on the spam and mention spam rules."
    });

    if (isLarge) {
        add({
            id: "notifications",
            title: "Default notifications are \"Only @mentions\"",
            severity: "warning",
            passed: guild.defaultMessageNotifications === 1,
            detail: `With ${memberCount.toLocaleString()} members, "All messages" floods new members with notifications and makes them leave.`,
            fix: "Server Settings → Overview → Default Notification Settings → Only @mentions."
        });

        const noSlowmode = textChannels.filter(c => {
            const ow = c.permissionOverwrites?.[guild.id];
            const denied = ow ? BigInt(ow.deny ?? 0) : 0n;
            const everyoneCanSend = has(everyonePerms, P.SEND_MESSAGES) && !has(denied, P.SEND_MESSAGES) && !has(denied, P.VIEW_CHANNEL);
            return everyoneCanSend && !c.rateLimitPerUser;
        });
        add({
            id: "slowmode",
            title: "Busy public channels have slowmode",
            severity: "suggestion",
            passed: noSlowmode.length === 0,
            detail: "Public channels without slowmode are easy to flood in a big server.",
            fix: "Edit each channel → Slowmode → a few seconds is enough to slow spammers down.",
            items: noSlowmode.map(c => `#${c.name}`)
        });
    }

    if (guild.features.has("COMMUNITY")) {
        add({
            id: "rules-channel",
            title: "Rules channel is set",
            severity: "suggestion",
            passed: !!guild.rulesChannelId,
            detail: "Community servers should show members where the rules are.",
            fix: "Server Settings → Community → Overview → Rules or Guidelines Channel."
        });
    }

    // ── channel overwrites ──
    const riskyChannels: string[] = [];
    const pingChannels: string[] = [];
    for (const c of channels) {
        const ow = c.permissionOverwrites?.[guild.id];
        if (!ow) continue;
        const allow = BigInt(ow.allow ?? 0);
        const danger = dangerousNames(allow);
        if (danger.length) riskyChannels.push(`#${c.name} (${danger.join(", ")})`);
        if (has(allow, P.MENTION_EVERYONE)) pingChannels.push(`#${c.name}`);
    }

    add({
        id: "channel-dangerous",
        title: "No channel gives @everyone moderation powers",
        severity: "critical",
        passed: riskyChannels.length === 0,
        detail: "These channels give every member a dangerous permission through a channel override.",
        fix: "Edit the channel → Permissions → @everyone → set these permissions back to neutral (/) or off (✕).",
        items: riskyChannels
    });

    add({
        id: "channel-ping",
        title: "No channel lets @everyone ping everyone",
        severity: "warning",
        passed: pingChannels.length === 0,
        detail: "These channels let any member ping the whole server.",
        fix: "Edit the channel → Permissions → @everyone → \"Mention @everyone\" → off.",
        items: pingChannels
    });

    const score = Math.max(0, 100 - results.filter(r => !r.passed).reduce((sum, r) => sum + PENALTY[r.severity], 0));
    return { guild, score, grade: gradeFor(score), results };
}

export function gradeFor(score: number) {
    if (score >= 90) return "A";
    if (score >= 75) return "B";
    if (score >= 60) return "C";
    if (score >= 40) return "D";
    return "F";
}

export function buildReportText(report: HealthReport) {
    const failed = report.results.filter(r => !r.passed);
    const icon: Record<Severity, string> = { critical: "🔴", warning: "🟠", suggestion: "🔵" };
    const lines = [
        `**${report.guild.name}** · Health score: **${report.score}/100 (${report.grade})**`,
        failed.length ? "" : "✅ No problems found!",
        ...failed.map(r => `${icon[r.severity]} ${r.title}${r.items?.length ? `: ${r.items.slice(0, 5).join(", ")}${r.items.length > 5 ? "…" : ""}` : ""}`)
    ];
    return lines.join("\n").trim();
}
