/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./styles.css";

import { classNameFactory } from "@utils/css";
import { copyWithToast } from "@utils/discord";
import { Guild, RenderModalProps } from "@vencord/discord-types";
import { GuildStore, IconUtils, Modal, openModal, PermissionsBits, PermissionStore, useMemo, UserStore, useState } from "@webpack/common";

import { buildReportText, CheckResult, HealthReport, runChecks, Severity } from "./checks";

const cl = classNameFactory("vc-hc-");

export function openHealthModal(guild: Guild) {
    openModal(props => <HealthModal guild={guild} modalProps={props} />);
}

export function openOverviewModal() {
    openModal(props => <OverviewModal modalProps={props} />);
}

const SECTIONS: [Severity, string][] = [
    ["critical", "Critical"],
    ["warning", "Warnings"],
    ["suggestion", "Suggestions"]
];

function ScoreBadge({ report, big }: { report: HealthReport; big?: boolean; }) {
    return (
        <div className={cl("score", `grade-${report.grade}`, { big: !!big })}>
            <span className={cl("score-number")}>{report.score}</span>
            {big && <span className={cl("score-grade")}>Grade {report.grade}</span>}
        </div>
    );
}

function CheckCard({ result }: { result: CheckResult; }) {
    return (
        <div className={cl("card", result.passed ? "passed" : result.severity)}>
            <div className={cl("card-title")}>
                <span className={cl("dot")} />
                {result.title}
            </div>
            {!result.passed && (
                <>
                    <p className={cl("detail")}>{result.detail}</p>
                    {!!result.items?.length && (
                        <div className={cl("items")}>
                            {result.items.slice(0, 25).map(i => <span key={i} className={cl("item")}>{i}</span>)}
                            {result.items.length > 25 && <span className={cl("item")}>+{result.items.length - 25} more</span>}
                        </div>
                    )}
                    <p className={cl("fix")}><b>How to fix:</b> {result.fix}</p>
                </>
            )}
        </div>
    );
}

function HealthModal({ guild, modalProps }: { guild: Guild; modalProps: RenderModalProps; }) {
    const report = useMemo(() => runChecks(guild), [guild.id]);
    const [showPassed, setShowPassed] = useState(false);
    const failed = report.results.filter(r => !r.passed);
    const passed = report.results.filter(r => r.passed);

    return (
        <Modal
            {...modalProps}
            size="lg"
            title={`Health Check · ${guild.name}`}
            actions={[
                { text: "Copy report", variant: "secondary", onClick: () => copyWithToast(buildReportText(report), "Report copied!") },
                { text: "Close", variant: "primary", onClick: modalProps.onClose }
            ]}
        >
            <div className={cl("content")}>
                <div className={cl("summary")}>
                    <ScoreBadge report={report} big />
                    <div className={cl("counts")}>
                        {SECTIONS.map(([sev, label]) => (
                            <span key={sev} className={cl("count", sev)}>
                                {failed.filter(r => r.severity === sev).length} {label.toLowerCase()}
                            </span>
                        ))}
                        <span className={cl("count", "passed")}>{passed.length} passed</span>
                    </div>
                </div>

                {failed.length === 0 && <p className={cl("all-good")}>No problems found. This server is well protected! 🎉</p>}

                {SECTIONS.map(([sev, label]) => {
                    const list = failed.filter(r => r.severity === sev);
                    if (!list.length) return null;
                    return (
                        <section key={sev} className={cl("section")}>
                            <h3 className={cl("section-title")}>{label}</h3>
                            {list.map(r => <CheckCard key={r.id} result={r} />)}
                        </section>
                    );
                })}

                {passed.length > 0 && (
                    <section className={cl("section")}>
                        <button className={cl("toggle")} onClick={() => setShowPassed(v => !v)}>
                            {showPassed ? "▾" : "▸"} Passed checks ({passed.length})
                        </button>
                        {showPassed && passed.map(r => <CheckCard key={r.id} result={r} />)}
                    </section>
                )}

                <p className={cl("note")}>Only settings you can see are checked. Some checks only run for big or Community servers.</p>
            </div>
        </Modal>
    );
}

function canManage(guild: Guild) {
    const me = UserStore.getCurrentUser();
    return guild.ownerId === me.id
        || PermissionStore.can(PermissionsBits.ADMINISTRATOR, guild)
        || PermissionStore.can(PermissionsBits.MANAGE_GUILD, guild);
}

function OverviewModal({ modalProps }: { modalProps: RenderModalProps; }) {
    const reports = useMemo(() =>
        GuildStore.getGuildsArray()
            .filter(canManage)
            .map(runChecks)
            .sort((a, b) => a.score - b.score),
    []);

    return (
        <Modal
            {...modalProps}
            size="md"
            title="Servers you manage"
            subtitle="Sorted from the least to the most protected. Click a server to see its report."
            actions={[{ text: "Close", variant: "primary", onClick: modalProps.onClose }]}
        >
            <div className={cl("content")}>
                {reports.length === 0 && <p className={cl("note")}>You don't own or manage any server.</p>}
                {reports.map(report => {
                    const { guild } = report;
                    const icon = guild.icon && IconUtils.getGuildIconURL({ id: guild.id, icon: guild.icon, canAnimate: false, size: 64 });
                    const problems = report.results.filter(r => !r.passed).length;
                    return (
                        <button key={guild.id} className={cl("row")} onClick={() => openHealthModal(guild)}>
                            {icon
                                ? <img className={cl("icon")} src={icon} alt="" />
                                : <div className={cl("icon", "acronym")}>{guild.name.slice(0, 2)}</div>}
                            <div className={cl("row-text")}>
                                <span className={cl("row-name")}>{guild.name}</span>
                                <span className={cl("row-sub")}>{problems ? `${problems} problem${problems > 1 ? "s" : ""}` : "No problems"}</span>
                            </div>
                            <ScoreBadge report={report} />
                        </button>
                    );
                })}
            </div>
        </Modal>
    );
}
