---
id: f1f23d77-289f-4072-8788-cd7fced1d221
title: 'FastQC-RS: Quality Control for Omics Data'
date: '2025-04-26T00:00:00Z'
category: guide
featured: false
draft: false
tags:
- docker
- bioinformatics
- genomics
description: Cargo and Docker workflows for FastQC-RS (fqc v0.3.4). Scans 8.86M Bacillus subtilis reads for Phred scores, GC distribution, and HTML QC reports.
image: /images/blogs/fastqc-rs-quality-control-for-omics-data.webp
coverAspect: wide
coverCaption: 'FASTQC-RS SRR3317165 · 8.86M-READ GC DISTRIBUTION (44% PEAK) & PHRED RIBBON'
type: note
---
# Mastering Quality Control in Omics with FastQC-RS
High-throughput sequencing generates massive amounts of data, but raw reads can contain errors, adapter remnants or biases that compromise downstream analyses. Performing quality control (QC) on FASTQ files *before and after* trimming is essential to catch these issues early. **FastQC-RS** is a modern, Rust-based QC tool that delivers fast, reliable assessments and easy-to-read HTML reports—perfect for genomics and transcriptomics workflows.


## What Is FastQC-RS?

[FastQC-RS](https://fastqc-rs.github.io/usage.html) is a command-line utility, inspired by the original [FastQC](https://www.bioinformatics.babraham.ac.uk/projects/fastqc/), that scans FASTQ files and generates detailed QC summaries. Written in Rust, it offers:

- **Speed:** Rapid analysis even on large files
- **Efficiency:** Low memory footprint and minimal CPU load
- **Active development:** Frequent releases with new features and fixes

## Key Features

FastQC-RS evaluates multiple aspects of your sequencing data and produces intuitive graphs and tables.

### Basic Statistics

Provides an overview of each file:

- **Total reads**
- **Average read length**
- **Average GC content**

<svg class="iso-svg" viewBox="0 0 720 336" xmlns="http://www.w3.org/2000/svg" font-family="Geist Sans, system-ui, sans-serif" font-size="12" role="img" aria-labelledby="b02-bsc-title">
  <title id="b02-bsc-title">FastQC-RS per-base nucleotide content across 100 bp reads from SRR3317165</title>
  <text x="360" y="26" text-anchor="middle" font-size="14.5" font-weight="600" fill="var(--fig-ink)">Per-Base Nucleotide Content (SRR3317165)</text>
  <text x="360" y="44" text-anchor="middle" font-size="10.5" fill="var(--fig-ink-muted)">8,860,157 reads · A/T ≈ 28% (2.48M) · G/C ≈ 22% (1.96M) · stabilized after 15 bp</text>
  <line x1="68.0" y1="290.0" x2="656.0" y2="290.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="61.0" y="293.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">0</text>
  <line x1="68.0" y1="234.0" x2="656.0" y2="234.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="61.0" y="237.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">1M</text>
  <line x1="68.0" y1="178.0" x2="656.0" y2="178.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="61.0" y="181.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">2M</text>
  <line x1="68.0" y1="122.0" x2="656.0" y2="122.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="61.0" y="125.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">3M</text>
  <line x1="68.0" y1="66.0" x2="656.0" y2="66.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="61.0" y="69.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">4M</text>
  <line x1="68.0" y1="290.0" x2="68.0" y2="294.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="68.0" y="306.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">0</text>
  <line x1="185.6" y1="290.0" x2="185.6" y2="294.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="185.6" y="306.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">20</text>
  <line x1="303.2" y1="290.0" x2="303.2" y2="294.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="303.2" y="306.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">40</text>
  <line x1="420.8" y1="290.0" x2="420.8" y2="294.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="420.8" y="306.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">60</text>
  <line x1="538.4" y1="290.0" x2="538.4" y2="294.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="538.4" y="306.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">80</text>
  <line x1="656.0" y1="290.0" x2="656.0" y2="294.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="656.0" y="306.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">100</text>
  <line x1="68.0" y1="66.0" x2="68.0" y2="290.0" stroke="var(--fig-axis)" stroke-width="1.2"/>
  <line x1="68.0" y1="290.0" x2="656.0" y2="290.0" stroke="var(--fig-axis)" stroke-width="1.2"/>
  <text x="362.0" y="322.0" text-anchor="middle" font-size="10.5" font-weight="500" fill="var(--fig-ink-secondary)">Position in read (bp)</text>
  <text x="24.0" y="178.0" text-anchor="middle" font-size="10.5" font-weight="500" fill="var(--fig-ink-secondary)" transform="rotate(-90 24.0 178.0)">Base count</text>
  <path d="M68.0,179.4 L73.9,179.6 L79.8,148.3 L85.6,191.3 L91.5,100.5 L97.4,82.5 L103.3,118.1 L109.2,105.4 L115.0,202.4 L120.9,152.3 L126.8,167.3 L132.7,162.2 L138.6,178.3 L144.4,184.6 L150.3,145.8 L156.2,143.7 L162.1,144.6 L168.0,143.4 L173.8,145.9 L179.7,147.3 L185.6,149.1 L191.5,150.6 L197.4,150.3 L203.2,149.0 L209.1,151.2 L215.0,150.0 L220.9,148.7 L226.8,149.6 L232.6,149.2 L238.5,149.0 L244.4,150.0 L250.3,150.4 L256.2,150.2 L262.0,151.4 L267.9,151.8 L273.8,150.5 L279.7,151.8 L285.6,151.0 L291.4,149.5 L297.3,150.5 L303.2,150.3 L309.1,149.9 L315.0,151.2 L320.8,151.2 L326.7,150.4 L332.6,151.7 L338.5,151.5 L344.4,150.1 L350.2,151.7 L356.1,150.8 L362.0,150.0 L367.9,151.4 L373.8,150.8 L379.6,150.3 L385.5,151.3 L391.4,151.9 L397.3,150.5 L403.2,151.8 L409.0,151.7 L414.9,150.6 L420.8,151.6 L426.7,151.4 L432.6,150.7 L438.4,151.8 L444.3,151.4 L450.2,150.9 L456.1,151.7 L462.0,151.6 L467.8,151.0 L473.7,152.5 L479.6,151.8 L485.5,150.7 L491.4,152.0 L497.2,151.9 L503.1,151.3 L509.0,152.3 L514.9,151.4 L520.8,150.9 L526.6,151.9 L532.5,152.0 L538.4,151.3 L544.3,152.4 L550.2,151.9 L556.0,151.1 L561.9,152.7 L567.8,152.4 L573.7,151.4 L579.6,152.9 L585.4,152.0 L591.3,151.7 L597.2,153.0 L603.1,152.3 L609.0,151.9 L614.8,152.9 L620.7,152.9 L626.6,152.2 L632.5,152.9 L638.4,152.7 L644.2,151.7 L650.1,153.3" fill="none" stroke="var(--fig-teal)" stroke-width="1.7" stroke-linejoin="round"/>
  <path d="M68.0,214.8 L73.9,83.2 L79.8,124.6 L85.6,77.9 L91.5,106.3 L97.4,186.3 L103.3,157.8 L109.2,175.3 L115.0,177.2 L120.9,130.0 L126.8,161.7 L132.7,129.3 L138.6,147.1 L144.4,150.3 L150.3,171.7 L156.2,157.7 L162.1,148.3 L168.0,147.6 L173.8,149.1 L179.7,150.5 L185.6,149.1 L191.5,149.8 L197.4,150.6 L203.2,151.3 L209.1,151.0 L215.0,152.1 L220.9,152.8 L226.8,152.7 L232.6,152.7 L238.5,152.3 L244.4,151.4 L250.3,152.1 L256.2,152.0 L262.0,151.4 L267.9,151.6 L273.8,151.8 L279.7,151.6 L285.6,151.9 L291.4,152.4 L297.3,151.5 L303.2,151.5 L309.1,151.8 L315.0,151.7 L320.8,151.7 L326.7,151.5 L332.6,151.0 L338.5,151.4 L344.4,151.4 L350.2,150.9 L356.1,151.7 L362.0,151.9 L367.9,151.3 L373.8,152.4 L379.6,151.9 L385.5,151.9 L391.4,151.8 L397.3,152.1 L403.2,151.5 L409.0,151.6 L414.9,151.9 L420.8,151.4 L426.7,151.6 L432.6,152.0 L438.4,151.3 L444.3,152.3 L450.2,152.2 L456.1,152.3 L462.0,152.3 L467.8,152.4 L473.7,151.9 L479.6,152.3 L485.5,152.7 L491.4,152.0 L497.2,152.5 L503.1,152.4 L509.0,152.2 L514.9,153.0 L520.8,152.0 L526.6,152.6 L532.5,151.8 L538.4,152.0 L544.3,152.2 L550.2,152.3 L556.0,152.4 L561.9,151.9 L567.8,152.1 L573.7,152.6 L579.6,151.7 L585.4,152.6 L591.3,152.5 L597.2,151.9 L603.1,152.1 L609.0,152.0 L614.8,151.9 L620.7,152.2 L626.6,152.2 L632.5,151.4 L638.4,152.3 L644.2,152.0 L650.1,151.9" fill="none" stroke="var(--fig-petrol)" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M68.0,176.0 L73.9,180.1 L79.8,180.0 L85.6,163.1 L91.5,230.6 L97.4,231.6 L103.3,209.6 L109.2,203.9 L115.0,112.5 L120.9,172.2 L126.8,208.4 L132.7,183.8 L138.6,176.0 L144.4,141.3 L150.3,175.6 L156.2,183.8 L162.1,184.7 L168.0,186.7 L173.8,185.5 L179.7,183.4 L185.6,182.7 L191.5,182.0 L197.4,182.1 L203.2,182.9 L209.1,181.9 L215.0,181.7 L220.9,183.3 L226.8,182.1 L232.6,181.4 L238.5,182.3 L244.4,181.7 L250.3,181.0 L256.2,181.9 L262.0,181.1 L267.9,180.1 L273.8,182.1 L279.7,180.8 L285.6,181.3 L291.4,182.1 L297.3,181.2 L303.2,180.9 L309.1,182.0 L315.0,180.8 L320.8,180.8 L326.7,181.7 L332.6,180.8 L338.5,180.5 L344.4,182.2 L350.2,181.3 L356.1,180.7 L362.0,181.3 L367.9,180.2 L373.8,179.6 L379.6,181.1 L385.5,180.5 L391.4,179.4 L397.3,180.8 L403.2,179.9 L409.0,180.1 L414.9,181.1 L420.8,180.2 L426.7,180.0 L432.6,180.5 L438.4,179.9 L444.3,179.2 L450.2,180.2 L456.1,179.5 L462.0,179.3 L467.8,180.6 L473.7,179.6 L479.6,179.2 L485.5,180.5 L491.4,179.3 L497.2,178.9 L503.1,179.9 L509.0,178.8 L514.9,178.7 L520.8,180.2 L526.6,179.1 L532.5,179.1 L538.4,180.1 L544.3,179.0 L550.2,179.1 L556.0,179.9 L561.9,178.9 L567.8,178.6 L573.7,179.5 L579.6,178.6 L585.4,178.7 L591.3,179.4 L597.2,178.7 L603.1,178.2 L609.0,179.5 L614.8,178.7 L620.7,178.4 L626.6,178.9 L632.5,178.7 L638.4,178.1 L644.2,179.2 L650.1,178.3" fill="none" stroke="var(--fig-peach)" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M68.0,94.8 L73.9,220.9 L79.8,211.0 L85.6,231.5 L91.5,226.5 L97.4,163.5 L103.3,178.3 L109.2,179.2 L115.0,171.8 L120.9,209.3 L126.8,126.5 L132.7,188.5 L138.6,162.4 L144.4,187.5 L150.3,170.7 L156.2,178.6 L162.1,186.3 L168.0,186.2 L173.8,183.3 L179.7,182.7 L185.6,182.9 L191.5,181.4 L197.4,180.9 L203.2,180.7 L209.1,179.7 L215.0,180.1 L220.9,179.1 L226.8,179.4 L232.6,180.6 L238.5,180.3 L244.4,180.8 L250.3,180.4 L256.2,179.8 L262.0,180.0 L267.9,180.5 L273.8,179.4 L279.7,179.7 L285.6,179.8 L291.4,179.9 L297.3,180.7 L303.2,181.2 L309.1,180.1 L315.0,180.1 L320.8,180.2 L326.7,180.3 L332.6,180.4 L338.5,180.6 L344.4,180.1 L350.2,180.0 L356.1,180.7 L362.0,180.7 L367.9,181.0 L373.8,181.0 L379.6,180.6 L385.5,180.2 L391.4,180.7 L397.3,180.3 L403.2,180.6 L409.0,180.4 L414.9,180.2 L420.8,180.6 L426.7,180.7 L432.6,180.6 L438.4,180.9 L444.3,181.0 L450.2,180.5 L456.1,180.4 L462.0,180.6 L467.8,179.9 L473.7,179.9 L479.6,180.6 L485.5,180.0 L491.4,180.5 L497.2,180.6 L503.1,180.3 L509.0,180.6 L514.9,180.7 L520.8,180.7 L526.6,180.2 L532.5,180.9 L538.4,180.4 L544.3,180.3 L550.2,180.6 L556.0,180.5 L561.9,180.3 L567.8,180.8 L573.7,180.3 L579.6,180.6 L585.4,180.6 L591.3,180.3 L597.2,180.3 L603.1,181.3 L609.0,180.4 L614.8,180.3 L620.7,180.4 L626.6,180.6 L632.5,180.7 L638.4,180.8 L644.2,180.8 L650.1,180.4" fill="none" stroke="var(--fig-coral)" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M68.0,288.9 L73.9,290.0 L79.8,290.0 L85.6,290.0 L91.5,290.0 L97.4,290.0 L103.3,290.0 L109.2,290.0 L115.0,290.0 L120.9,290.0 L126.8,290.0 L132.7,290.0 L138.6,290.0 L144.4,290.0 L150.3,290.0 L156.2,290.0 L162.1,290.0 L168.0,290.0 L173.8,290.0 L179.7,290.0 L185.6,290.0 L191.5,290.0 L197.4,290.0 L203.2,290.0 L209.1,290.0 L215.0,290.0 L220.9,290.0 L226.8,290.0 L232.6,290.0 L238.5,290.0 L244.4,290.0 L250.3,290.0 L256.2,290.0 L262.0,290.0 L267.9,289.9 L273.8,289.9 L279.7,290.0 L285.6,290.0 L291.4,290.0 L297.3,290.0 L303.2,290.0 L309.1,290.0 L315.0,290.0 L320.8,290.0 L326.7,290.0 L332.6,290.0 L338.5,290.0 L344.4,290.0 L350.2,290.0 L356.1,290.0 L362.0,290.0 L367.9,290.0 L373.8,290.0 L379.6,290.0 L385.5,290.0 L391.4,290.0 L397.3,290.0 L403.2,290.0 L409.0,290.0 L414.9,290.0 L420.8,290.0 L426.7,290.0 L432.6,290.0 L438.4,290.0 L444.3,290.0 L450.2,290.0 L456.1,290.0 L462.0,290.0 L467.8,290.0 L473.7,290.0 L479.6,290.0 L485.5,290.0 L491.4,290.0 L497.2,290.0 L503.1,290.0 L509.0,290.0 L514.9,290.0 L520.8,290.0 L526.6,290.0 L532.5,290.0 L538.4,290.0 L544.3,290.0 L550.2,290.0 L556.0,290.0 L561.9,290.0 L567.8,290.0 L573.7,290.0 L579.6,290.0 L585.4,290.0 L591.3,290.0 L597.2,290.0 L603.1,290.0 L609.0,290.0 L614.8,290.0 L620.7,290.0 L626.6,290.0 L632.5,290.0 L638.4,290.0 L644.2,290.0 L650.1,290.0" fill="none" stroke="var(--fig-slate)" stroke-width="1.3" stroke-linejoin="round"/>
  <circle cx="662" cy="142" r="3" fill="var(--fig-teal)"/>
  <text x="670" y="145.5" font-family="Geist Mono, monospace" font-size="10.5" font-weight="600" fill="var(--fig-teal)">A</text>
  <circle cx="662" cy="160" r="3" fill="var(--fig-petrol)"/>
  <text x="670" y="163.5" font-family="Geist Mono, monospace" font-size="10.5" font-weight="600" fill="var(--fig-petrol)">T</text>
  <circle cx="662" cy="184" r="3" fill="var(--fig-peach)"/>
  <text x="670" y="187.5" font-family="Geist Mono, monospace" font-size="10.5" font-weight="600" fill="var(--fig-peach)">C</text>
  <circle cx="662" cy="200" r="3" fill="var(--fig-coral)"/>
  <text x="670" y="203.5" font-family="Geist Mono, monospace" font-size="10.5" font-weight="600" fill="var(--fig-coral)">G</text>
  <circle cx="662" cy="289" r="3" fill="var(--fig-slate)"/>
  <text x="670" y="292.5" font-family="Geist Mono, monospace" font-size="10.5" font-weight="600" fill="var(--fig-slate)">N</text>
</svg>

| Metric                | Value        |
| --------------------- | ------------ |
| Total reads           | 8,860,157    |
| Average read length   | 100          |
| Average GC content    | 44%          |
| File name             | SRR3317165_1.fastq.gz |

Shows quality (Phred) scores at each position in the read:

<svg class="iso-svg" viewBox="0 0 720 332" xmlns="http://www.w3.org/2000/svg" font-family="Geist Sans, system-ui, sans-serif" font-size="12" role="img" aria-labelledby="b02-phred-title">
  <title id="b02-phred-title">FastQC-RS per-base Phred quality score profile showing median Q37 to Q39 across SRR3317165 reads</title>
  <text x="360" y="26" text-anchor="middle" font-size="14.5" font-weight="600" fill="var(--fig-ink)">Per-Base Phred Quality Score Profile</text>
  <text x="360" y="44" text-anchor="middle" font-size="10.5" fill="var(--fig-ink-muted)">SRR3317165 · median Q37–Q39 across core read · gentle 3′ decay to Q34.5 at 99 bp</text>
  <line x1="64.0" y1="286.0" x2="680.0" y2="286.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="289.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">Q26</text>
  <line x1="64.0" y1="242.0" x2="680.0" y2="242.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="245.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">Q30</text>
  <line x1="64.0" y1="198.0" x2="680.0" y2="198.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="201.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">Q34</text>
  <line x1="64.0" y1="154.0" x2="680.0" y2="154.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="157.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">Q38</text>
  <line x1="64.0" y1="110.0" x2="680.0" y2="110.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="113.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">Q42</text>
  <line x1="64.0" y1="66.0" x2="680.0" y2="66.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="69.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">Q46</text>
  <line x1="64.0" y1="286.0" x2="64.0" y2="290.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="64.0" y="302.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">0</text>
  <line x1="188.4" y1="286.0" x2="188.4" y2="290.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="188.4" y="302.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">20</text>
  <line x1="312.9" y1="286.0" x2="312.9" y2="290.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="312.9" y="302.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">40</text>
  <line x1="437.3" y1="286.0" x2="437.3" y2="290.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="437.3" y="302.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">60</text>
  <line x1="561.8" y1="286.0" x2="561.8" y2="290.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="561.8" y="302.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">80</text>
  <line x1="680.0" y1="286.0" x2="680.0" y2="290.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="680.0" y="302.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">99</text>
  <line x1="64.0" y1="66.0" x2="64.0" y2="286.0" stroke="var(--fig-axis)" stroke-width="1.2"/>
  <line x1="64.0" y1="286.0" x2="680.0" y2="286.0" stroke="var(--fig-axis)" stroke-width="1.2"/>
  <text x="372.0" y="318.0" text-anchor="middle" font-size="10.5" font-weight="500" fill="var(--fig-ink-secondary)">Position in read (bp)</text>
  <text x="20.0" y="176.0" text-anchor="middle" font-size="10.5" font-weight="500" fill="var(--fig-ink-secondary)" transform="rotate(-90 20.0 176.0)">Phred score</text>
  <line x1="64" y1="242.0" x2="680" y2="242.0" stroke="var(--fig-chartreuse)" stroke-width="1" stroke-dasharray="4 3" opacity="0.75"/>
  <text x="676" y="237.0" text-anchor="end" font-family="Geist Mono, monospace" font-size="9" fill="var(--fig-chartreuse)">Q30</text>
  <line x1="244.4" y1="82.5" x2="244.4" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="241.2" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="256.9" y1="82.5" x2="256.9" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="253.7" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="269.3" y1="82.5" x2="269.3" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="266.1" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="281.8" y1="82.5" x2="281.8" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="278.6" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="294.2" y1="82.5" x2="294.2" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="291.0" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="306.7" y1="82.5" x2="306.7" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="303.5" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="319.1" y1="82.5" x2="319.1" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="315.9" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="331.6" y1="82.5" x2="331.6" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="328.4" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="344.0" y1="82.5" x2="344.0" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="340.8" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="356.4" y1="82.5" x2="356.4" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="353.2" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="368.9" y1="82.5" x2="368.9" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="365.7" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="381.3" y1="82.5" x2="381.3" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="378.1" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="393.8" y1="82.5" x2="393.8" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="390.6" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="406.2" y1="82.5" x2="406.2" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="403.0" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="418.7" y1="82.5" x2="418.7" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="415.5" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="431.1" y1="82.5" x2="431.1" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="427.9" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="443.6" y1="82.5" x2="443.6" y2="209.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="440.4" y="132.0" width="6.4" height="33.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="524.4" y1="99.0" x2="524.4" y2="275.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="521.2" y="165.0" width="6.4" height="44.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="536.9" y1="99.0" x2="536.9" y2="275.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="533.7" y="165.0" width="6.4" height="44.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="549.3" y1="99.0" x2="549.3" y2="275.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="546.1" y="165.0" width="6.4" height="44.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="561.8" y1="99.0" x2="561.8" y2="275.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="558.6" y="165.0" width="6.4" height="44.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="574.2" y1="99.0" x2="574.2" y2="275.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="571.0" y="165.0" width="6.4" height="44.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="586.7" y1="99.0" x2="586.7" y2="275.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="583.5" y="165.0" width="6.4" height="44.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="599.1" y1="99.0" x2="599.1" y2="275.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="595.9" y="165.0" width="6.4" height="44.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="611.6" y1="99.0" x2="611.6" y2="275.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="608.4" y="165.0" width="6.4" height="44.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="624.0" y1="99.0" x2="624.0" y2="275.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="620.8" y="165.0" width="6.4" height="44.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="636.4" y1="99.0" x2="636.4" y2="275.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="633.2" y="165.0" width="6.4" height="44.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="648.9" y1="99.0" x2="648.9" y2="275.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="645.7" y="165.0" width="6.4" height="44.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="661.3" y1="99.0" x2="661.3" y2="275.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="658.1" y="165.0" width="6.4" height="44.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="673.8" y1="99.0" x2="673.8" y2="275.0" stroke="var(--fig-axis)" stroke-width="1" opacity="0.55"/>
  <rect x="670.6" y="165.0" width="6.4" height="44.0" rx="1.2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="0.9"/>
  <line x1="64.0" y1="209.0" x2="76.4" y2="209.0" stroke="var(--fig-teal)" stroke-width="2" opacity="0.65"/>
  <line x1="82.7" y1="165.0" x2="138.7" y2="165.0" stroke="var(--fig-teal)" stroke-width="2" opacity="0.65"/>
  <line x1="144.9" y1="132.0" x2="238.2" y2="132.0" stroke="var(--fig-teal)" stroke-width="2" opacity="0.65"/>
  <line x1="456.0" y1="165.0" x2="518.2" y2="165.0" stroke="var(--fig-teal)" stroke-width="2" opacity="0.65"/>
  <path d="M64.0,209.7 L71.8,207.8 L79.6,190.3 L87.4,169.2 L95.2,166.4 L103.0,166.4 L110.8,166.5 L118.6,166.6 L126.4,166.7 L134.2,165.7 L142.0,155.9 L149.8,144.7 L157.6,143.4 L165.4,143.5 L173.2,143.7 L181.0,144.0 L188.8,144.2 L196.6,144.5 L204.4,144.9 L212.2,145.2 L219.9,145.6 L227.7,146.0 L235.5,146.4 L243.3,146.9 L251.1,147.4 L258.9,147.9 L266.7,148.5 L274.5,149.1 L282.3,149.7 L290.1,150.4 L297.9,151.1 L305.7,151.9 L313.5,152.7 L321.3,153.5 L329.1,154.4 L336.9,155.3 L344.7,156.3 L352.5,157.3 L360.3,158.3 L368.1,159.4 L375.9,160.4 L383.7,161.5 L391.5,162.7 L399.3,163.8 L407.1,164.9 L414.9,166.1 L422.7,167.2 L430.5,168.4 L438.3,169.5 L446.1,170.7 L453.9,171.8 L461.7,172.9 L469.5,174.0 L477.3,175.0 L485.1,176.1 L492.9,177.0 L500.7,178.0 L508.5,178.9 L516.3,179.8 L524.1,180.6 L531.8,181.4 L539.6,182.2 L547.4,182.9 L555.2,183.6 L563.0,184.2 L570.8,184.8 L578.6,185.4 L586.4,185.9 L594.2,186.4 L602.0,186.9 L609.8,187.3 L617.6,187.7 L625.4,188.1 L633.2,188.4 L641.0,188.8 L648.8,189.1 L656.6,189.3 L664.4,189.6 L672.2,189.8 L680.0,190.0" fill="none" stroke="var(--fig-coral)" stroke-width="2.2" stroke-linejoin="round"/>
  <line x1="510" y1="53" x2="528" y2="53" stroke="var(--fig-coral)" stroke-width="2.2"/>
  <text x="533" y="56" font-size="9.5" fill="var(--fig-ink-muted)">Median Q</text>
  <rect x="595" y="48" width="12" height="9" rx="1.5" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)"/>
  <text x="612" y="56" font-size="9.5" fill="var(--fig-ink-muted)">IQR (25–75%)</text>
</svg>

### Per-sequence GC Content

Detects unusual GC patterns that may indicate contamination or bias:

<svg class="iso-svg" viewBox="0 0 720 318" xmlns="http://www.w3.org/2000/svg" font-family="Geist Sans, system-ui, sans-serif" font-size="12" role="img" aria-labelledby="b02-gcdist-title">
  <title id="b02-gcdist-title">FastQC-RS per-sequence GC content distribution peaking sharply at 44% GC</title>
  <text x="360" y="26" text-anchor="middle" font-size="14.5" font-weight="600" fill="var(--fig-ink)">Per-Sequence GC Content Distribution</text>
  <text x="360" y="44" text-anchor="middle" font-size="10.5" fill="var(--fig-ink-muted)">SRR3317165 · unimodal peak at 44% GC (~535K reads) · no contamination secondary peak</text>
  <line x1="68.0" y1="272.0" x2="678.0" y2="272.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="61.0" y="275.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">0</text>
  <line x1="68.0" y1="234.5" x2="678.0" y2="234.5" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="61.0" y="238.0" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">100K</text>
  <line x1="68.0" y1="197.1" x2="678.0" y2="197.1" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="61.0" y="200.6" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">200K</text>
  <line x1="68.0" y1="159.6" x2="678.0" y2="159.6" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="61.0" y="163.1" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">300K</text>
  <line x1="68.0" y1="122.2" x2="678.0" y2="122.2" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="61.0" y="125.7" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">400K</text>
  <line x1="68.0" y1="84.7" x2="678.0" y2="84.7" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="61.0" y="88.2" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">500K</text>
  <line x1="68.0" y1="272.0" x2="68.0" y2="276.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="68.0" y="288.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">10%</text>
  <line x1="144.2" y1="272.0" x2="144.2" y2="276.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="144.2" y="288.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">20%</text>
  <line x1="220.5" y1="272.0" x2="220.5" y2="276.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="220.5" y="288.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">30%</text>
  <line x1="296.8" y1="272.0" x2="296.8" y2="276.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="296.8" y="288.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">40%</text>
  <line x1="373.0" y1="272.0" x2="373.0" y2="276.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="373.0" y="288.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">50%</text>
  <line x1="449.2" y1="272.0" x2="449.2" y2="276.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="449.2" y="288.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">60%</text>
  <line x1="525.5" y1="272.0" x2="525.5" y2="276.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="525.5" y="288.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">70%</text>
  <line x1="601.8" y1="272.0" x2="601.8" y2="276.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="601.8" y="288.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">80%</text>
  <line x1="678.0" y1="272.0" x2="678.0" y2="276.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="678.0" y="288.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">90%</text>
  <line x1="68.0" y1="66.0" x2="68.0" y2="272.0" stroke="var(--fig-axis)" stroke-width="1.2"/>
  <line x1="68.0" y1="272.0" x2="678.0" y2="272.0" stroke="var(--fig-axis)" stroke-width="1.2"/>
  <text x="373.0" y="304.0" text-anchor="middle" font-size="10.5" font-weight="500" fill="var(--fig-ink-secondary)">Mean GC content (%)</text>
  <text x="24.0" y="169.0" text-anchor="middle" font-size="10.5" font-weight="500" fill="var(--fig-ink-secondary)" transform="rotate(-90 24.0 169.0)">Sequence count</text>
  <path d="M83.2,272.0 L84.5,272.0 L90.9,272.0 L98.5,272.0 L106.1,272.0 L113.8,272.0 L121.4,272.0 L129.0,271.9 L136.6,271.9 L144.2,271.8 L151.9,271.6 L159.5,271.3 L167.1,270.7 L174.8,269.7 L182.4,268.2 L190.0,266.0 L197.6,262.9 L205.2,258.8 L212.9,253.9 L220.5,248.0 L228.1,240.8 L235.8,231.6 L243.4,220.1 L251.0,206.9 L258.6,193.2 L266.2,179.0 L273.9,163.5 L281.5,146.4 L289.1,129.6 L296.8,113.8 L304.4,99.4 L312.0,87.1 L319.6,76.9 L327.2,72.3 L334.9,72.6 L342.5,76.8 L350.1,85.4 L357.8,98.7 L365.4,115.9 L373.0,134.7 L380.6,153.3 L388.2,171.2 L395.9,189.1 L403.5,205.8 L411.1,220.9 L418.8,232.9 L426.4,243.6 L434.0,252.3 L441.6,258.3 L449.2,262.8 L456.9,266.5 L464.5,268.6 L472.1,269.9 L479.8,270.8 L487.4,271.3 L495.0,271.6 L502.6,271.8 L510.2,271.8 L517.9,271.9 L525.5,271.9 L533.1,271.9 L540.8,272.0 L548.4,272.0 L556.0,272.0 L563.6,272.0 L571.2,272.0 L578.9,272.0 L586.5,272.0 L594.1,272.0 L601.8,272.0 L610.6,272.0 L624.6,272.0 L637.3,272.0 L639.9,272.0 L639.9,272.0 L83.2,272.0 Z" fill="var(--fig-teal-soft)"/>
  <line x1="327.2" y1="72.3" x2="327.2" y2="272.0" stroke="var(--fig-coral)" stroke-width="1" stroke-dasharray="3 3" opacity="0.75"/>
  <path d="M83.2,272.0 L84.5,272.0 L90.9,272.0 L98.5,272.0 L106.1,272.0 L113.8,272.0 L121.4,272.0 L129.0,271.9 L136.6,271.9 L144.2,271.8 L151.9,271.6 L159.5,271.3 L167.1,270.7 L174.8,269.7 L182.4,268.2 L190.0,266.0 L197.6,262.9 L205.2,258.8 L212.9,253.9 L220.5,248.0 L228.1,240.8 L235.8,231.6 L243.4,220.1 L251.0,206.9 L258.6,193.2 L266.2,179.0 L273.9,163.5 L281.5,146.4 L289.1,129.6 L296.8,113.8 L304.4,99.4 L312.0,87.1 L319.6,76.9 L327.2,72.3 L334.9,72.6 L342.5,76.8 L350.1,85.4 L357.8,98.7 L365.4,115.9 L373.0,134.7 L380.6,153.3 L388.2,171.2 L395.9,189.1 L403.5,205.8 L411.1,220.9 L418.8,232.9 L426.4,243.6 L434.0,252.3 L441.6,258.3 L449.2,262.8 L456.9,266.5 L464.5,268.6 L472.1,269.9 L479.8,270.8 L487.4,271.3 L495.0,271.6 L502.6,271.8 L510.2,271.8 L517.9,271.9 L525.5,271.9 L533.1,271.9 L540.8,272.0 L548.4,272.0 L556.0,272.0 L563.6,272.0 L571.2,272.0 L578.9,272.0 L586.5,272.0 L594.1,272.0 L601.8,272.0 L610.6,272.0 L624.6,272.0 L637.3,272.0 L639.9,272.0" fill="none" stroke="var(--fig-teal)" stroke-width="2.2" stroke-linejoin="round"/>
  <circle cx="327.2" cy="72.3" r="4.5" fill="var(--fig-chartreuse)" stroke="var(--fig-bg)" stroke-width="1.5"/>
  <text x="337.2" y="74.3" font-family="Geist Mono, monospace" font-size="10" font-weight="600" fill="var(--fig-ink)">Peak · 44% GC</text>
</svg>


## Why Choose FastQC-RS?

- **Rust-powered performance:** Faster scans with lower resource use
- **Clear HTML reports:** Eye-catching visuals with minimal interpretation overhead
- **Workflow integration:** Plug in easily to Snakemake, Nextflow, Galaxy, etc.
- **Frequent updates:** Active community and regular improvements

## Installing FastQC-RS

### 🦀 Cargo Local Installation
Note that `conda install fastqc` installs the separate Java-based **FastQC** tool. To install **FastQC-RS** (the Rust implementation), install via Cargo or use a prebuilt binary / container:

1. Install FastQC-RS using Cargo (requires Rust toolchain):

    ```bash
    cargo install fastqc-rs
    ```
2. Verify the installation:

    ```bash
    fqc --version
    ```
    This should print the installed `fastqc-rs` (`fqc`) version number, e.g., `fqc 0.3.4`.

    **Notes**: Make sure `~/.cargo/bin` is on your `PATH`, or use the Docker setup below for zero-dependency portability.

### 🐳 Docker Local Installation
A containerized setup ensures reproducibility and portability:

1. Create a `dockerfile.fastqcrs` in your working directory.

    <details>

    <summary>Example Dockerfile for FastQC-RS</summary>
    Here I provide a dockerfile that you can use to install FastQC-RS in a relatively slim image. For more examples, go to my [`SeqContainerLab`](https://github.com/gabenavarro/SeqContainerLab) repository. To install with the one provided below, just copy and paste Docker build code below into an empty file and save it as `dockerfile.fastqcrs`

    ```docker
    FROM mambaorg/micromamba:2.0-debian11

    RUN micromamba install \
        -c bioconda \
        -c conda-forge \
        fastqc-rs==0.3.4 \
        && micromamba clean -a -y
    ```
    </details>

<br>

Using `dockerfile.fastqcrs` above, run the following commdan to build.
```bash
docker build \
-f ./dockerfile.fastqcrs \
-t fastqc-rs:0.3.4 .
```

## Basic Usage Example

First, download example FASTQ files from the [European Nucleotide Archive (ENA)](https://www.ebi.ac.uk/ena/browser/home).

```bash
# Make directory, to download your data into
mkdir data
# Download FASTQ files for Bacillus subtilis ALBA01
wget -nc -P ./data ftp://ftp.sra.ebi.ac.uk/vol1/fastq/SRR331/005/SRR3317165/SRR3317165_1.fastq.gz
wget -nc -P ./data ftp://ftp.sra.ebi.ac.uk/vol1/fastq/SRR331/005/SRR3317165/SRR3317165_2.fastq.gz
```

Now that we have the data, lets go through two examples. Conda and Docker installed FastQC.

### Conda

For the conda environment, its pretty straightforwrad. Just run the following command.

```bash
fqc -q ./data/SRR3317165_1.fastq.gz > ./data/SRR3317165_1.html
```

- `-q ./data/SRR3317165_1.fastq.gz`:
        The FASTQ file to be assessed.
- `> ./data/SRR3317165_1.html`: Specifies the directory for output report.

### Docker

For the Docker environment, the command gets a bit more involved, but dont sweat it. It works all the same, and since its in a Docker environment its much easier to plug into a cloud based pipeline.

```bash
docker run --rm -it \
  -v "$(pwd):/app" \
  fastqc-rs:0.3.4 \
  --user 1000:1000 \
  bash -c \
  "fqc -q /app/data/SRR3317165_1.fastq.gz > /app/data/SRR3317165_1.html"
```

## Integrating FastQC-RS into Your Workflow

FastQC-RS is ideally used in conjunction with preprocessing tools like fastp or Trimmomatic. Typically, you would:

1. Run FastQC-RS to assess initial data quality.
2. Preprocess (e.g., adapter trimming, quality filtering).
3. Re-run FastQC-RS to confirm data improvements.

## Conclusion

FastQC remains indispensable in modern bioinformatics, providing clear, actionable insights into sequencing data quality. Integrating FastQC into your omics workflows helps ensure robust and reliable data analysis outcomes.

Happy sequencing and quality checking!

---

**References:**

- [FastQC-RS](https://fastqc-rs.github.io/usage.html)
- [FastQC Documentation](https://www.bioinformatics.babraham.ac.uk/projects/fastqc/)
- [SeqContainerLab](https://github.com/gabenavarro/SeqContainerLab)
- [European Nucleotide Archive](https://www.ebi.ac.uk/ena/browser/home)
- [Mamba](https://mamba.readthedocs.io/en/latest/index.html)
- [Conda](https://docs.conda.io/projects/conda/en/latest/user-guide/install/index.html)
- [Anaconda](https://www.anaconda.com/docs/getting-started/anaconda/install)
- [Docker](https://docs.docker.com/engine/install/)
- [WSL](https://learn.microsoft.com/en-us/windows/wsl/install)
