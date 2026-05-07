---
title: "Amazon Renewed Allegedly Shipped Me a Compromised Laptop — The 21-Minute Forensic Smoking Gun"
date: 2026-05-05T18:00:00-04:00
lastmod: 2026-05-07T20:00:00-04:00
draft: false
description: "Forensic evidence shows an Amazon Renewed seller — ElectronicsBazaar Store, a d/b/a of Kay Kay Overseas Corporation — allegedly installed PC App Store adware and a Bright VPN residential proxy on a Dell Latitude 7420 — 84 days before I powered it on. Independent confirmation by Malwarebytes. Civil action filed in Volusia County, Florida (Case No. 2026-17782-COCI)."
keywords:
  - Amazon Renewed adware
  - Amazon Renewed scam
  - Amazon Renewed program standards violated
  - Amazon Renewed fraud
  - ElectronicsBazaar Store Amazon
  - Kay Kay Overseas Corporation
  - Bright VPN preinstalled laptop
  - PC App Store malware
  - Dell Latitude 7420 Renewed
  - Amazon A-to-z claim adware
  - residential proxy laptop
  - refurbished laptop adware
categories:
  - Consumer Protection
  - Investigations
tags:
  - Amazon Renewed
  - forensics
  - alleged fraud
  - Bright VPN
  - PC App Store
  - ElectronicsBazaar Store
  - Kay Kay Overseas Corporation
  - consumer protection
images:
  - /images/amazon-renewed-laptop/arl-settings-bright-vpn.png
schema:
  type: "Article"
  author: "Bowman Web Services"
slug: "amazon-renewed-laptop-allegedly-preinstalled-adware-bright-vpn"
---

> **Case Filed — May 7, 2026 Update.** *Bowman v. Amazon.com, Inc. and Kay Kay Overseas Corporation d/b/a ElectronicsBazaar Store*, Case No. 2026-17782-COCI, County Court of the Seventh Judicial Circuit in and for Volusia County, Florida. Pretrial conference set for August 11, 2026. Claims arise under the Florida Deceptive and Unfair Trade Practices Act (FDUTPA), Fla. Stat. § 501.201 et seq.

I bought a "Renewed" Dell Latitude 7420 on Amazon. Three days after I powered it on for the first time, a popup appeared on my screen asking me to "Choose a recommended antivirus to secure your data" — a documented scareware pattern, branded **PC App Store**.

That popup is what kicked off the forensic work. What I found, layer by layer, is the kind of thing Amazon's Renewed program standards explicitly forbid. Allegedly preinstalled adware. Allegedly preinstalled residential proxy software. A 21-minute manual install sequence on the seller's bench, recorded in the laptop's own Prefetch directory, **84 days before I logged in for the first time.**

Independently confirmed by Malwarebytes: 15 threats across three PUP (potentially unwanted program) families.

A **BBB complaint has been filed against Amazon.com**, and a **civil action has been filed in Volusia County, Florida**, both alleging Amazon's failure to enforce its own Renewed program standards. Status updates will be appended to this article as the case develops.

Here is everything I found, with the receipts.

---

## What I bought

On May 1, 2026, I placed an Amazon order for a Dell Latitude 7420 Business Laptop, sold under the **Amazon Renewed** program — Amazon's official refurbished-electronics tier with its own published quality standards. Specs as listed: 11th Gen Intel Core i7-1185G7, 32GB RAM, 512GB SSD, 14" FHD touchscreen, Windows 11 Pro, carbon fiber finish.

The package was delivered to my front door in Port Orange, Florida on May 3, 2026. Order total: **$489.89** ($459.99 plus tax). The order was sold and shipped by a third-party seller — **ElectronicsBazaar Store**, a doing-business-as name for the legal entity **Kay Kay Overseas Corporation**. The transaction is covered by the **Amazon A-to-z Guarantee**.

I powered it on the evening of delivery, set up my Microsoft account, installed my normal working tools, and got to work. Standard new-laptop-day routine.

## What I found three days later

May 6, 2026, around 4:30 AM. I'd left the laptop running overnight. When I came back to it, this was on my screen:

> *"Choose a recommended antivirus to secure your data."*  Powered by **PC App Store™**.

I've been doing web work since 2009. I know what scareware looks like. I know I didn't install anything called PC App Store. So I asked the obvious question: **where did this come from, and when did it get here?**

That's where the forensic trail starts.

## The 21-minute smoking gun

Windows keeps a folder called **Prefetch** at `C:\Windows\Prefetch`. Every time an executable runs, Windows writes a `.pf` file logging when it ran. The Prefetch creation timestamp on a `.pf` file is the time that program was executed for the first time on this Windows install.

Prefetch is forensic gold because it can't be easily faked, it's enabled by default, and it survives unless someone deliberately wipes it. The seller did not wipe it.

{{< figure src="/images/amazon-renewed-laptop/arl-prefetch-full-timeline.png" alt="PowerShell output of C:\\Windows\\Prefetch listing showing fresh OS install on 2/3/2026, hardware QA on 2/9, and the PCAPPSTORE/REGEDIT/CMD/BRIGHT VPN sequence on 2/10/2026" caption="The full Prefetch timeline — every executable that ran on this laptop, in order, since the seller wiped and reinstalled Windows on Feb 3, 2026. The 9:50 AM → 10:11 AM block on Feb 10 is the smoking gun." >}}

The full timeline, every entry pulled directly from Prefetch and file system metadata:

| Date | Time | Event |
|---|---|---|
| 2/3/2026 | 5:50 AM | Fresh Windows install completed (`OOBENETWORKCONNECTIONFLOW.EXE`) |
| 2/9/2026 | 5:39 AM – 7:16 AM | Hardware QA tools run (`HDSentinel`, `BurnInTest`, `KeyboardTest`, `LCDTest`, `BIOEnrollment`, `MSINFO32`) |
| 2/9/2026 | 8:24 AM | `C:\ProgramData\BrightData` folder created |
| 2/9/2026 | 8:24 AM | `C:\Program Files (x86)\Bright VPN` folder created |
| **2/10/2026** | **9:50:08 AM** | **`PCAPPSTORE.EXE` first execution** |
| 2/10/2026 | 9:53:42 AM | `REGEDIT.EXE` opened — manual registry editing |
| 2/10/2026 | 10:11:19 AM | `CMD.EXE` opened — manual command prompt |
| **2/10/2026** | **10:11:29 AM** | **`BRIGHT VPN.EXE` first execution** |
| 2/16 + 2/26/2026 | — | Additional QA passes by seller |
| **5/3/2026** | **8:01:10 PM** | **My first logon** (`FIRSTLOGONANIM.EXE`) |
| 5/6/2026 | 3:29 AM | `UPDATER` executes silently while laptop in standby |
| 5/6/2026 | 4:29 AM | `PCAPPSTORE.EXE` last execution — scareware popup to me |

Read that timeline carefully.

**February 10, 2026, 9:50:08 AM:** PC App Store runs for the first time on this laptop.

**February 10, 2026, 10:11:29 AM:** Bright VPN runs for the first time on this laptop.

**That's 21 minutes and 21 seconds apart.** REGEDIT and CMD are opened in between. The Prefetch sequence — adware installer, registry editor, command prompt, residential-proxy installer, in order, on a single workstation session — is what an attended manual install looks like in the artifact record.

**The seller did the fresh Windows install themselves on February 3rd.** Seven days later, on the same machine, Prefetch records the install of three programs that are not part of a stock Windows or Dell factory image. There was no intervening user; the laptop did not leave the seller's environment between Feb 3 and shipment. The forensic record is consistent with manual loading of these programs on a laptop being prepared for sale as **Amazon Renewed — "as-new" condition.**

I did not power this laptop on for the first time until **May 3, 2026 at 8:01 PM.**

That's an 84-day gap.

{{< figure src="/images/amazon-renewed-laptop/arl-prefetch-pcappstore-updaters.png" alt="PowerShell prefetch query filtered to PCAPP, APPSTORE, AUTOAPP, UPDATE, NWJS — showing PCAPPSTORE first run 2/10/2026 9:50:08 AM and a string of UPDATER executions on 5/3, 5/5, and 5/6/2026" caption="Filtered PowerShell query showing PC App Store's original Feb 10 install and the cascade of UPDATER executions starting the moment I powered the laptop on. The 5/6 4:29:19 AM entry is the scareware popup." >}}

## What was actually installed

### PC App Store — adware / PUP

PC App Store is documented adware. Industry signatures and writeups exist from major vendors:

- **Trend Micro** Knowledge Base article tmka-12075 covers PC App Store removal.
- **Malwarebytes** signature: `PUP.Optional.PCAppStore`.
- **BleepingComputer** has covered the family in multiple removal guides.

Documented PUP-family behaviors include scareware popups (the one I received), browser-search hijacking, persistence through scheduled tasks, and telemetry. The scareware popup behavior was directly observed on this device.

### Bright VPN — residential proxy software

Bright VPN is a product of **Bright Data Ltd.** — a corporate descendant of Hola Networks Ltd. (Hola VPN). The 2015 Hola incident, documented at adios-hola.org and across contemporaneous security press, involved residential bandwidth from Hola users being resold to commercial customers as proxy capacity.

The residential-proxy business model is documented in Bright Data's own marketing materials: end-user devices that have the software installed make their residential internet connection available as a commercial proxy exit node. Bright Data's third-party customers — including web scrapers, marketing-data firms, and other paying users — route their internet traffic through the residential IP of the host device. Whatever those customers do online exits *the host's* network, attached to the host's IP address and ISP account.

If one of those third-party customers engages in abusive activity — credential stuffing, content scraping, or terms-of-service violations targeted at geo-restricted services — the source IP that gets logged, complained about, or named in a takedown is the host's, not Bright Data's.

This program was on my laptop, fully installed, **before I had ever touched the machine.**

{{< figure src="/images/amazon-renewed-laptop/arl-settings-bright-vpn.png" alt="Windows Settings → Apps → Installed apps screen showing Bright VPN version 1.557.755, publisher Bright Data Ltd., installation date 2/9/2026" caption="Windows Settings confirms it: Bright VPN 1.557.755 by Bright Data Ltd., install date 2/9/2026 — 84 days before I powered on the laptop." >}}

The Windows event logs on this device also record a service named **`BVPNPreinstallMonitorService`**, with internal workflow stages labeled `exec`, `windows_audit`, `oobe`, and `autostart`. The naming convention appears consistent with an OEM preinstall workflow. I am not characterizing the contractual relationship between the seller and any third party from the laptop alone; the forensic record establishes only what executed on the device and when.

## Independent confirmation: Malwarebytes flagged 15 threats

I'm not asking anyone to take the Prefetch analysis on faith. I ran a full scan with Malwarebytes — the industry-standard commercial anti-malware scanner used by enterprises and consumers worldwide.

It scanned 197,663 files and flagged **15 threats across three PUP families**, every one of them matching what the manual forensics had already pinned:

{{< figure src="/images/amazon-renewed-laptop/arl-malwarebytes-15-threats.png" alt="Malwarebytes scan complete screen showing 15 threats found, 197,663 files scanned, with red 'Issues found that need your attention' alert" caption="Malwarebytes scan complete: 15 threats across three PUP families, 197,663 files scanned. Independent confirmation of what the manual Prefetch forensics already showed." >}}

- **`PUP.Optional.PCAppStore`** — registry persistence under `HKU\...\SOFTWARE\PCAppStore`.
- **`PUP.Optional.BrightData`** — fully installed program: `C:\Program Files (x86)\Bright VPN\Bright VPN.exe`, Start Menu shortcut, `HKLM\...\Uninstall\` registry entry.
- **`PUP.Optional.VeryFast`** — a third unwanted program family, deposited under `C:\Users\<me>\AppData\Local\Temp\~NSUA.TMP\`.

So now there are **two independent forensic methods** — manual Prefetch + commercial scanner — pointing to the same conclusion. Different tools. Same answer.

## Amazon Renewed program standards — allegedly violated

Amazon's own **Renewed** program publishes specific quality standards. Among them, sellers participating in Renewed are required to ship products that:

- **Have undergone a fresh OS install** with no previous-user data.
- **Contain no preinstalled adware, PUPs, or third-party software** that wasn't there from the manufacturer.
- **Arrive in "as-new" condition** — visually and functionally indistinguishable from new.

The forensic evidence on this laptop establishes that the seller **did** perform a fresh OS install on February 3, 2026. That part of the program standard, they followed.

The Prefetch evidence then shows three programs — PC App Store, Bright VPN, and the Bright Data service — installed and executed on the same machine seven days later, before any consumer logon. Those installations appear inconsistent with the second Renewed standard (no preinstalled PUPs). The third standard — "as-new condition" — is functionally inconsistent with a Dell laptop carrying a residential-proxy service that begins phoning home the moment it is connected to the internet.

The seller is responsible regardless of where the hardware was sourced — Dell, a corporate fleet refresh, a recycler, or anywhere else. The fresh Windows install and the alleged installation sequence are recorded on the same machine, on the same bench, seven days apart.

## The seller of record

Per the Amazon order detail page for this purchase, the seller is **ElectronicsBazaar Store** — a doing-business-as name for the legal entity **Kay Kay Overseas Corporation**.

Per the seller's own About Seller blurb on Amazon, Kay Kay Overseas Corporation describes itself as a refurbisher of "premium and 'equal to new' quality" PCs, and operates parallel storefronts on Amazon, eBay, and Newegg under the ElectronicsBazaar brand. The corporate name format is consistent with a non-US legal domicile.

That detail matters for what comes next.

## A note on Amazon's seller-rotation behavior

The Amazon product page for this listing rotates third-party sellers in real time. The seller displayed at the moment a buyer adds the item to cart is not necessarily the seller who fulfills the shipment; Amazon's UI can swap the active offer between cart, checkout, and order confirmation as inventory and pricing across the marketplace shift. The seller of record for any specific transaction is the entity that ultimately ships the order, but that final assignment is not always surfaced to the buyer in a way that allows pre-purchase identification.

This is part of why marketplace-design accountability is properly directed at Amazon. A consumer transacting under the Renewed program's "as-new condition" promise cannot reliably identify which third-party seller they are buying from until after the order is in motion. The buyer is relying on Amazon's program enforcement, not on direct due diligence of a specific seller they had the opportunity to vet.

## Why this is Amazon's problem to fix

When I first started writing this up, the obvious move looked like: file regulatory complaints against the seller. BBB. State Attorney General. FTC. Maybe small claims.

That theory falls apart on contact with reality. Kay Kay Overseas Corporation is, by available indicators, a foreign entity. **BBB has no jurisdiction over foreign companies.** State AG enforcement actions don't reach them. Small-claims judgments against foreign defendants are uncollectable paper. Even a journalism-style writeup doesn't move them, because their commercial position does not depend on US brand reputation — it depends on **Amazon's** brand reputation, under Amazon's program standards, on Amazon's marketplace.

So the question isn't who Kay Kay Overseas Corporation answers to. It's who **Amazon** answers to when one of its Renewed-program sellers ships compromised hardware to American consumers under Amazon's "as-new condition" promise.

The answer is: **Amazon is the only party with both the responsibility and the capability to act.** Amazon owns the Renewed program. Amazon sets the standards. Amazon takes a fee on every sale. Amazon publishes the A-to-z Guarantee that is supposed to protect buyers from exactly this category of violation. And Amazon is a US-domiciled, publicly-traded company with the infrastructure to issue replacements, audit a seller's other Renewed inventory, and remove non-conforming product from the marketplace.

This complaint is with Amazon. Not Kay Kay Overseas Corporation.

## What I'm asking Amazon for

1. **Replacement Dell Latitude 7420**, in genuine "as-new" condition, shipped at no cost. Not a refund-after-return — the current laptop is preserved evidence and stays in that posture.
2. **An audit of ElectronicsBazaar Store / Kay Kay Overseas Corporation's other Amazon Renewed listings**, particularly Dell Latitude inventory shipped during the same QA window (February 2026). If this seller is doing it once, the marketplace-integrity question is whether they are doing it at scale.
3. **A pattern check across the broader Amazon Renewed marketplace** for the `BVPNPreinstallMonitorService` signature and the PC App Store binary. Other consumers may be carrying this software right now without knowing.
4. **Written confirmation** that Amazon has investigated this seller's Renewed-program compliance and taken appropriate corrective action.

## What you can do if this happened to you

If you bought a laptop, desktop, or phone through Amazon Renewed in the last 12 months and you have seen unexpected popups, browser redirects, slow performance, or a "Bright VPN" entry in your installed apps list, do not assume it is something you picked up. Run these four checks:

1. Open **Settings → Apps → Installed apps**. Sort by install date. Anything installed *before* you first powered the machine on did not come from you. Screenshot it.
2. Run **Malwarebytes** (free version is fine). Save the scan report.
3. Open PowerShell as Administrator and run:

   ```powershell
   Get-ChildItem C:\Windows\Prefetch -Filter *.pf |
     Sort-Object CreationTime |
     Select-Object Name, CreationTime, LastWriteTime
   ```

   Anything older than your first logon is preinstalled, not yours.
4. **File an Amazon A-to-z claim** under "item materially different from description." You can request a **partial refund** — meaning you keep the device and get money back. Amazon does grant partial A-to-z refunds in cases like this; most consumers don't know to ask.

For a paper trail with teeth, file a **BBB complaint against Amazon.com, Inc.** (Seattle, WA) — not against the third-party seller. Frame it as Amazon's failure to enforce its own Renewed program standards. BBB's response window is 14 days and Amazon's BBB-response team treats these seriously because they affect Amazon's accreditation rating.

You can also email **Amazon Executive Customer Relations** at `ecr@amazon.com` (cc `jeff@amazon.com`) with the same evidence package — that path tends to surface the matter to a corporate reviewer within a few business days.

---

## Update log

**May 3, 2026 — Delivery.** Dell Latitude 7420 delivered to Port Orange, Florida. Order total $489.89 ($459.99 + Florida sales tax), Amazon Renewed program, sold and shipped by ElectronicsBazaar Store / Kay Kay Overseas Corporation, transaction covered by the Amazon A-to-z Guarantee.

**May 6, 2026 — Forensic discovery.** Manual Prefetch timeline analysis and a full Malwarebytes scan complete. PC App Store, Bright VPN, and a third PUP family (`PUP.Optional.VeryFast`) identified, with first-execution timestamps recorded 84 days before initial consumer logon. Findings, screenshots, and methodology documented above.

**May 6, 2026 — BBB complaint filed against Amazon.com, Inc.** (Seattle, WA), naming ElectronicsBazaar Store / Kay Kay Overseas Corporation as the seller of record. Filing identifies Amazon's failure to enforce its published Renewed program standards and requests replacement, seller audit, and a marketplace-wide pattern check. Standard BBB response window is 14 days.

**May 6, 2026 — Civil action filed.** *Bowman v. Amazon.com, Inc. and Kay Kay Overseas Corporation d/b/a ElectronicsBazaar Store*, Case No. 2026-17782-COCI, County Court of the Seventh Judicial Circuit in and for Volusia County, Florida. Pretrial conference set for August 11, 2026. Claims grounded in the Florida Deceptive and Unfair Trade Practices Act (FDUTPA), Fla. Stat. § 501.201 et seq.

**May 7, 2026 — Amazon Executive Customer Relations contacted.** Email sent to `ecr@amazon.com` with a link to this article and the underlying evidence package (Prefetch export, Malwarebytes report, Windows Settings screenshots, order detail page, BBB complaint receipt, and case filing).

Future entries will be added here as the matter develops: Amazon's response, the seller's response, court filings, regulatory acknowledgments, and any new evidence.

If you bought a Renewed laptop from this seller — or you have screenshots showing the same `BVPNPreinstallMonitorService` or PC App Store install on your machine — contact Bowman Web Services. Independent evidence helps build the marketplace-integrity record.

— Tommy Bowman
Bowman Web Services LLC, Daytona Beach, Florida

*Nothing on this page is a legal accusation against any party who is not named as a defendant in the case captioned above. Every factual claim about this device is documented above with timestamps, file paths, and tool output that anyone can independently verify on the same laptop. Inferences about seller conduct are clearly labeled as inferences. The word "alleged" is used where a legal element of fraud, deception, or contractual violation is implied but has not been adjudicated.*
