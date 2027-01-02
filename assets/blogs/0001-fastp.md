---
id: 63844571-3f9b-448e-b410-aac83af3f4ee
title: Speeding Up FASTQ Preprocessing with FastP
date: '2025-04-26T00:00:00Z'
category: guide
featured: false
draft: false
tags:
- bioinformatics
- docker
- genomics
description: 'Containerizing FastP v0.24.1 with Micromamba for single-pass FASTQ preprocessing: adapter detection, Phred and low-complexity filtering, paired-end overlap correction, and HTML/JSON QC reports on Bacillus subtilis reads.'
image: /images/blogs/speeding-up-fastq-preprocessing-with-fastp.webp
coverAspect: square
coverCaption: 'FASTP SRR3317165 · PHRED Q-PROFILE & Q20/Q30 FILTERING GAIN (96.6% PASS)'
type: note
---
# Speeding Up FASTQ Preprocessing with FastP
In next-generation sequencing (NGS) workflows, **clean data is critical**. Low-quality reads, adapter sequences, and other artifacts can heavily impact downstream analyses like genome assembly, transcript quantification, or variant calling. **FastP** is a modern, ultra-efficient tool that performs **both quality control and read cleaning** — all in a single fast pass through your FASTQ files. Let's dive into how you can install and use FastP for your omics pipelines!

---

## What is FastP?

[FastP](https://github.com/OpenGene/fastp/tree/v0.24.1) is an all-in-one FASTQ preprocessing tool written in C++ designed for maximum speed and minimal memory usage. Whether you're trimming adapters, filtering poor-quality reads, or visualizing sequencing quality, FastP handles it all — and does it **very quickly**.

FastP highlights:
- **Adapter trimming** (automatic detection for paired-end reads)
- **Base quality filtering** (Phred score based)
- **Length filtering** (minimum read length enforcement)
- **Low complexity read filtering**
- **Overlapping paired-end read correction**
- **Comprehensive quality reports** (HTML + JSON)

---

## Why Choose FastP?

- 🚀 **Lightning speed**: Preprocess large FASTQ files in minutes, not hours.
- 🛠 **Built-in quality control**: Get clean data *and* QC reports without extra tools.
- 🧹 **All-in-one solution**: No need to chain multiple tools like cutadapt + Trimmomatic + FastQC.
- ☁️ **Cloud ready**: Easily containerized with Docker for scalable workflows.
- 🛠 **Frequent updates**: Actively maintained by the community.

---

## Installing FastP

### 🐍 Conda Local Installation

1. Install FastP using [conda](https://docs.conda.io/projects/conda/en/latest/user-guide/install/index.html):

    ```bash
    conda install -c bioconda fastp=0.24.1
    ```
    or, if you prefer [mamba](https://mamba.readthedocs.io/en/latest/index.html):

    ```bash
    mamba install -c bioconda fastp=0.24.1
    ```
2. Verify the installation:

    ```bash
    fastp --version
    ```
    > This should return the version number, e.g., `fastp 0.24.1`.

    **Notes**: If you are using a conda environment, make sure to activate it first. Also, if you are using a different version of FastP, adjust the version number accordingly.

### 🐳 Docker Local Installation

This installs FastP v0.24.1 inside a lightweight container — perfect for local or cloud workflows. To build the Docker image:

1. Create a `Dockerfile.fastp` in your working directory.

    <details>
    <summary>Example Dockerfile for FastP</summary>

    ```docker
    FROM mambaorg/micromamba:2.0-debian11

    RUN micromamba install -c bioconda -c conda-forge fastp==0.24.1 \
        && micromamba clean -a -y
    ```
    </details>

2. Build the Docker image:

    ```bash
    docker build \
      -f Dockerfile.fastp \
      -t fastp:0.24.1 .
    ```

3. Verify the installation:

    ```bash
    docker run --rm fastp:0.24.1 fastp --version
    ```
    > This should return the version number, e.g., `fastp 0.24.1`.

    **Notes**: If you are using a different version of FastP, adjust the version number accordingly.

---

### ☁️ Cloud Deployment (Google Cloud Platform)

1. Build the image locally as shown above.
2. Tag it for GCP Artifact Registry:

    ```bash
    docker tag fastp:0.24.1 us-central1-docker.pkg.dev/my-project-id/my-repo/fastp:0.24.1
    ```

3. Push it to the Artifact Registry:

    ```bash
    docker push us-central1-docker.pkg.dev/my-project-id/my-repo/fastp:0.24.1
    ```

    > Ensure you have `gcloud` CLI installed and configured for authentication.

---

## Running FastP on Sample Data

### 📥 Download Test FASTQ Files

Let's grab a paired-end dataset for *Bacillus subtilis* ALBA01 strain from the European Nucleotide Archive:

```bash
# Make data directory if it doesn't exist,
mkdir -p data
# Download FASTQ files for Bacillus subtilis ALBA01
wget -nc -P ./data ftp://ftp.sra.ebi.ac.uk/vol1/fastq/SRR331/005/SRR3317165/SRR3317165_1.fastq.gz
wget -nc -P ./data ftp://ftp.sra.ebi.ac.uk/vol1/fastq/SRR331/005/SRR3317165/SRR3317165_2.fastq.gz
```


### 🚀 Process with FastP (Docker)

Now let's run preprocessing:

```bash
docker run --rm -it \
  -v "$(pwd):/app" \
  --user 1000:1000 \
  fastp:0.24.1 \
  bash -c '
    fastp \
      --in1 "/app/data/SRR3317165_1.fastq.gz" \
      --in2 "/app/data/SRR3317165_2.fastq.gz" \
      --out1 "/app/data/SRR3317165_1.trim.fastq.gz" \
      --out2 "/app/data/SRR3317165_2.trim.fastq.gz" \
      --unpaired1 "/app/data/SRR3317165_1.trim_up.fastq.gz" \
      --unpaired2 "/app/data/SRR3317165_2.trim_up.fastq.gz" \
      --qualified_quality_phred 20 \
      --detect_adapter_for_pe \
      --length_required 50 \
      --correction \
      --low_complexity_filter \
      --complexity_threshold 30 \
      --html /app/data/fastp.html \
      --json /app/data/fastp.json \
      --thread 16'
```


### 📂 Output Files

FastP will generate:

| File | Description |
|-----|-------------|
| `SRR3317165_1.trim.fastq.gz` | Trimmed forward reads |
| `SRR3317165_2.trim.fastq.gz` | Trimmed reverse reads |
| `SRR3317165_1.trim_up.fastq.gz` | Unpaired forward reads |
| `SRR3317165_2.trim_up.fastq.gz` | Unpaired reverse reads |
| `fastp.html` | Interactive QC report |
| `fastp.json` | Machine-readable QC report |

### 📊 Quality Report

<svg class="iso-svg" viewBox="0 0 720 362" xmlns="http://www.w3.org/2000/svg" font-family="Geist Sans, system-ui, sans-serif" font-size="12" role="img" aria-labelledby="b01-fastp-title">
  <title id="b01-fastp-title">FastP SRR3317165 quality control summary dashboard showing 96.57% reads passed, Q20 rising to 98.81%, and Q30 rising to 95.11%</title>
  <text x="360" y="26" text-anchor="middle" font-size="14.5" font-weight="600" fill="var(--fig-ink)">FastP Quality Control Summary — SRR3317165</text>
  <text x="360" y="44" text-anchor="middle" font-size="10.5" fill="var(--fig-ink-muted)">fastp v0.24.1 · paired-end 2 × 100 bp · duplication 4.07% · insert peak 167 bp</text>
  <rect x="26.0" y="60.0" width="158.0" height="74.0" rx="8.0" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="1.2"/>
  <text x="38" y="79" font-family="Geist Mono, monospace" font-size="9" font-weight="600" fill="var(--fig-ink-muted)">TOTAL READS PASSED</text>
  <text x="38" y="106" font-size="13.5" font-weight="600" fill="var(--fig-ink)">17.11M / 17.72M</text>
  <text x="38" y="123" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-teal)">96.57% retained</text>
  <rect x="196.0" y="60.0" width="158.0" height="74.0" rx="8.0" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="1.2"/>
  <text x="208" y="79" font-family="Geist Mono, monospace" font-size="9" font-weight="600" fill="var(--fig-ink-muted)">Q20 BASES</text>
  <text x="208" y="106" font-size="13.5" font-weight="600" fill="var(--fig-ink)">98.81%</text>
  <text x="208" y="123" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-teal)">↑ from 97.80% (+1.01 pp)</text>
  <rect x="366.0" y="60.0" width="158.0" height="74.0" rx="8.0" fill="var(--fig-chartreuse-soft)" stroke="var(--fig-chartreuse-border)" stroke-width="1.2"/>
  <text x="378" y="79" font-family="Geist Mono, monospace" font-size="9" font-weight="600" fill="var(--fig-ink-muted)">Q30 BASES</text>
  <text x="378" y="106" font-size="13.5" font-weight="600" fill="var(--fig-ink)">95.11%</text>
  <text x="378" y="123" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-chartreuse)">↑ from 93.54% (+1.57 pp)</text>
  <rect x="536.0" y="60.0" width="158.0" height="74.0" rx="8.0" fill="var(--fig-petrol-soft)" stroke="var(--fig-petrol-border)" stroke-width="1.2"/>
  <text x="548" y="79" font-family="Geist Mono, monospace" font-size="9" font-weight="600" fill="var(--fig-ink-muted)">MEAN GC CONTENT</text>
  <text x="548" y="106" font-size="13.5" font-weight="600" fill="var(--fig-ink)">43.91%</text>
  <text x="548" y="123" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-petrol)">raw 43.97% · mean 99 bp</text>
  <text x="36" y="160" font-size="11.5" font-weight="600" fill="var(--fig-ink)">Quality Retention</text>
  <line x1="64.0" y1="304.0" x2="350.0" y2="304.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="307.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">90%</text>
  <line x1="64.0" y1="239.0" x2="350.0" y2="239.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="242.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">95%</text>
  <line x1="64.0" y1="174.0" x2="350.0" y2="174.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="177.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">100%</text>
  <line x1="135.5" y1="304.0" x2="135.5" y2="308.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="135.5" y="320.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">Q20 Bases</text>
  <line x1="278.5" y1="304.0" x2="278.5" y2="308.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="278.5" y="320.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">Q30 Bases</text>
  <line x1="64.0" y1="174.0" x2="64.0" y2="304.0" stroke="var(--fig-axis)" stroke-width="1.2"/>
  <line x1="64.0" y1="304.0" x2="350.0" y2="304.0" stroke="var(--fig-axis)" stroke-width="1.2"/>
  <rect x="82" y="202.6" width="44" height="101.4" rx="4" fill="var(--fig-slate-soft)" stroke="var(--fig-slate-border)" stroke-width="1.4"/>
  <text x="104" y="196.6" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" font-weight="600" fill="var(--fig-ink)">97.8%</text>
  <rect x="134" y="189.5" width="44" height="114.5" rx="4" fill="var(--fig-teal-soft)" stroke="var(--fig-teal)" stroke-width="1.4"/>
  <text x="156" y="183.5" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" font-weight="600" fill="var(--fig-ink)">98.8%</text>
  <rect x="225" y="258.0" width="44" height="46.0" rx="4" fill="var(--fig-slate-soft)" stroke="var(--fig-slate-border)" stroke-width="1.4"/>
  <text x="247" y="252.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" font-weight="600" fill="var(--fig-ink)">93.5%</text>
  <rect x="277" y="237.6" width="44" height="66.4" rx="4" fill="var(--fig-chartreuse-soft)" stroke="var(--fig-chartreuse)" stroke-width="1.4"/>
  <text x="299" y="231.6" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" font-weight="600" fill="var(--fig-ink)">95.1%</text>
  <rect x="225" y="151" width="9" height="9" rx="2" fill="var(--fig-slate-soft)" stroke="var(--fig-slate-border)"/>
  <text x="238" y="159" font-size="9.5" fill="var(--fig-ink-muted)">Raw</text>
  <rect x="275" y="151" width="9" height="9" rx="2" fill="var(--fig-teal-soft)" stroke="var(--fig-teal)"/>
  <text x="288" y="159" font-size="9.5" fill="var(--fig-ink-muted)">Filtered</text>
  <text x="394" y="160" font-size="11.5" font-weight="600" fill="var(--fig-ink)">Read Filtering Breakdown (17.72M total)</text>
  <text x="394" y="194" font-size="10.5" fill="var(--fig-ink-secondary)">Passed filters</text>
  <rect x="488" y="183" width="198" height="16" rx="4" fill="var(--fig-surface)"/>
  <rect x="488" y="183" width="198.0" height="16" rx="4" fill="var(--fig-teal-soft)" stroke="var(--fig-teal)" stroke-width="1.2"/>
  <text x="495.0" y="194.5" text-anchor="start" font-family="Geist Mono, monospace" font-size="9" font-weight="600" fill="var(--fig-ink)">17.11M (96.57%)</text>
  <text x="394" y="223" font-size="10.5" fill="var(--fig-ink-secondary)">Low quality</text>
  <rect x="488" y="212" width="198" height="16" rx="4" fill="var(--fig-surface)"/>
  <rect x="488" y="212" width="67.3" height="16" rx="4" fill="var(--fig-coral-soft)" stroke="var(--fig-coral)" stroke-width="1.2"/>
  <text x="561.3" y="223.5" text-anchor="start" font-family="Geist Mono, monospace" font-size="9" font-weight="600" fill="var(--fig-ink)">501.1K (2.83%)</text>
  <text x="394" y="252" font-size="10.5" fill="var(--fig-ink-secondary)">Too short</text>
  <rect x="488" y="241" width="198" height="16" rx="4" fill="var(--fig-surface)"/>
  <rect x="488" y="241" width="27.7" height="16" rx="4" fill="var(--fig-peach-soft)" stroke="var(--fig-peach)" stroke-width="1.2"/>
  <text x="521.7" y="252.5" text-anchor="start" font-family="Geist Mono, monospace" font-size="9" font-weight="600" fill="var(--fig-ink)">101.2K (0.57%)</text>
  <text x="394" y="281" font-size="10.5" fill="var(--fig-ink-secondary)">Corrected</text>
  <rect x="488" y="270" width="198" height="16" rx="4" fill="var(--fig-surface)"/>
  <rect x="488" y="270" width="15.8" height="16" rx="4" fill="var(--fig-petrol-soft)" stroke="var(--fig-petrol)" stroke-width="1.2"/>
  <text x="509.8" y="281.5" text-anchor="start" font-family="Geist Mono, monospace" font-size="9" font-weight="600" fill="var(--fig-ink)">23.2K (0.13%)</text>
  <text x="394" y="310" font-size="10.5" fill="var(--fig-ink-secondary)">Too many N</text>
  <rect x="488" y="299" width="198" height="16" rx="4" fill="var(--fig-surface)"/>
  <rect x="488" y="299" width="6.9" height="16" rx="4" fill="var(--fig-slate-soft)" stroke="var(--fig-slate)" stroke-width="1.2"/>
  <text x="500.9" y="310.5" text-anchor="start" font-family="Geist Mono, monospace" font-size="9" font-weight="600" fill="var(--fig-ink)">5.3K (0.03%)</text>
  <text x="360" y="346" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9" fill="var(--fig-ink-muted)">Detected adapters: CTGTCTCTTATACACATCTCCGAGCCCACGAGAC (R1) · CTGTCTCTTATACACATCTGACGCTGCCGACGA (R2)</text>
</svg>

---

## Key FastP Parameters You Should Know

| Parameter | Purpose |
|-----------|---------|
| `--in1` / `--in2` | Input FASTQ files |
| `--out1` / `--out2` | Output trimmed FASTQ files |
| `--qualified_quality_phred` | Base quality threshold (default 15) |
| `--detect_adapter_for_pe` | Auto-detect adapters for paired-end reads |
| `--correction` | Overlapping read correction |
| `--length_required` | Minimum length to keep read |
| `--low_complexity_filter` | Remove low complexity sequences |
| `--html` | Generate HTML QC report |
| `--thread` | Number of threads for multithreading |

---

## FastP in Your Omics Workflow

A standard workflow incorporating FastP would look like this:

1. **Raw Data QC**: Run [FastQC-RS](https://fastqc-rs.github.io/usage.html) to assess unprocessed reads.
2. **Preprocessing**: Run FastP to trim adapters, filter reads, and generate clean datasets.
3. **Post-QC**: Run FastQC-RS again to confirm data quality improvements.
4. **Analysis**: Proceed to alignment, assembly, or quantification steps.

---

## 🎯 Conclusion

**FastP** is an amazing tool for sequencing data preprocessing — ultra-fast, user-friendly, and packed with features. If you are building NGS workflows for genomics, transcriptomics, or metagenomics projects, FastP is the perfect starting point for producing high-quality, reliable datasets.

Clean data leads to better science!

---

## 📚 References

- [FastP GitHub](https://github.com/OpenGene/fastp)
- [FastP Documentation](https://github.com/OpenGene/fastp/blob/v0.24.1/README.md)
- [European Nucleotide Archive (ENA)](https://www.ebi.ac.uk/ena/browser/home)
- [Docker Documentation](https://docs.docker.com/get-docker/)
- [Google Cloud SDK](https://cloud.google.com/sdk/docs/install)
- [SeqContainerLab GitHub](https://github.com/gabenavarro/SeqContainerLab)
