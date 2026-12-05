/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { OptionType } from "@utils/types";

export const settings = definePluginSettings({
    maxAdminRoles: {
        type: OptionType.NUMBER,
        description: "How many Administrator roles are fine before it counts as a problem.",
        default: 3
    },
    largeServerThreshold: {
        type: OptionType.NUMBER,
        description: "Member count from which extra checks run (notifications, slowmode).",
        default: 1000
    }
});
