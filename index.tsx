/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { findGroupChildrenByChildId, NavContextMenuPatchCallback } from "@api/ContextMenu";
import definePlugin from "@utils/types";
import { Guild } from "@vencord/discord-types";
import { Menu } from "@webpack/common";

import { openHealthModal, openOverviewModal } from "./HealthModal";
import { settings } from "./settings";

export const AUTHOR = { name: "lucas.vmm", id: 418195992605884427n };

const patch: NavContextMenuPatchCallback = (children, { guild }: { guild?: Guild; }) => {
    if (!guild) return;

    const item = (
        <Menu.MenuItem
            id="vc-server-health-check"
            label="Server Health Check"
            action={() => openHealthModal(guild)}
        />
    );

    const group = findGroupChildrenByChildId("privacy", children);
    if (group) group.push(item);
    else children.push(item);
};

export default definePlugin({
    name: "ServerHealthCheck",
    description: "Scores a server's security and moderation setup and tells you exactly what to fix.",
    tags: ["Servers", "Utility"],
    authors: [AUTHOR],
    searchTerms: ["security", "audit", "moderation", "safety", "health"],
    settings,

    contextMenus: {
        "guild-context": patch,
        "guild-header-popout": patch
    },

    toolboxActions: {
        "Check servers I manage": openOverviewModal
    }
});
