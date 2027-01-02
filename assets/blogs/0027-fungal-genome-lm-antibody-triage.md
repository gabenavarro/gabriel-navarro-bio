---
id: dfaf7eb0-870f-4a57-a4b8-9dad5fdefd04
title: 'Training a 2B Fungal Genome LM and Closing the Wet-Lab Antibody Loop'
date: '2026-06-02T00:00:00Z'
category: essay
featured: false
draft: false
tags:
- genomic-lm
- protein-design
- boltz
- rfdiffusion
- antibody
description: Lessons from pre-training a 2B fungal genome language model on 4,000 genomes, fine-tuning 8B foundation models, and coupling RFDiffusion, ESM, and Boltz to cut wet-lab antibody screening cost by 40%.
image: /images/blogs/training-a-2b-fungal-genome-lm-and-closing-the-wet-lab-antibody-loop.webp
coverAspect: landscape
coverCaption: 'PDB 3HFM · ANTIBODY FAB-ANTIGEN INTERFACE & 2B/8B GENOME LM TRIAGE'
type: article
---
# Training a 2B Fungal Genome LM and Closing the Wet-Lab Antibody Loop

*By Gabriel Navarro* <br/>
June 2, 2026

## Why Generalist Genomic Foundation Models Struggle on Fungi

Large genomic foundation models trained predominantly on vertebrate genomes and broad metagenomic databases absorb heavy codon usage bias, splicing grammars, and regulatory motifs tailored to mammalian biology. When you apply those off-the-shelf embeddings directly to industrial filamentous fungi or specialized fermentation hosts, zero-shot variant effect rankings quickly degrade on intergenic promoters, intron boundaries, and biosynthetic cluster architecture.

At Triplebar, solving variant prioritization for strain engineering meant training domain-specific models directly on the evolutionary distributions we cared about. Rather than relying exclusively on distant mammalian weights, we assembled and curated a training corpus of 4,000 fungal genomes and trained a dedicated 2B-parameter genome language model across 16 GPUs using multi-node distributed workflows. Grounding pre-training directly in fungal phylogenetic variation yielded a 15% improvement in variant effect prediction accuracy for industrial strain engineering targets compared with generic baselines.

## Fitting 2B Pre-Training and 8B Fine-Tuning Inside Fixed GPU Memory

Moving from a notebook prototype to 2B pre-training and 8B genotype-phenotype fine-tuning forces disciplined GPU memory budgeting before hyperparameter sweeps even begin. Activation memory, optimizer state replicas, and long genomic context windows exhaust device HBM far faster than parameter counts alone suggest.

Our PyTorch training stack relied on three practical pillars to keep multi-node runs stable without specialized hardware heroics:

- **Mixed-precision `bf16` training plus FlashAttention kernels**: Keeping query-key-value attention intermediates inside GPU SRAM prevents quadratic HBM pressure on long genomic windows while avoiding `fp16` dynamic-range underflow.
- **Selective activation checkpointing**: Recomputing nonlinear transformer layers during the backward pass traded roughly 25% extra arithmetic compute for massive activation memory headroom, letting us scale 8B genotype-phenotype fine-tuning cleanly inside cluster GPU limits.
- **Strict evaluation harnesses tied to held-out clades**: Instead of grading validation perplexity over random genomic splits where homologous paralogs leak across train and test, evaluation splits isolated genetically distinct clades so any reported gain reflected genuine sequence-level generalization.

## Pairing RFDiffusion, ESM, and Boltz for Naive Antibody Triage

Genomic sequence models solve one half of modern computational biology: deciding which edits or host pathways matter. On the biologics side, the bottleneck is generating diverse binder hypotheses and discarding biophysical dead ends before synthesis and affinity assays consume wet-lab capacity.

No single protein model covers both sequence creativity and physical complex validation reliably on its own. Our naive antibody triage workflow separates generation and verification across complementary architectures:

1. **Backbone exploration with RFDiffusion**: SE(3)-equivariant denoising diffusion generates structurally diverse complementarity-determining region (CDR) backbone hypotheses tailored to target epitope geometry.
2. **Sequence likelihood and biophysical priors with ESM**: Protein language model log-likelihoods flag unnatural framework substitutions, aggregation-prone patches, and low-conservation sequence outliers early.
3. **All-atom complex verification with Boltz**: Open-weights biomolecular structure prediction folds candidate antibody-antigen complexes jointly, surfacing interface PAE and structural confidence drops that sequence-only scores miss.

Running this multi-stage in silico triage filter before ordering DNA or running plate assays cut experimental antibody screening costs by 40% while raising hit density per synthesis batch.

## Measuring Computational Biology Strictly by Experimental Yield

Across ten years spanning marine natural products chemistry, Brightseed's Forager AI phytonutrient platform (100x throughput, 50+ in vitro confirmed bioactives), Hexagon Bio's distributed LC-MS/MS metabolomics (5x hit throughput), Amyris's multi-omics integration, and Triplebar's genome and protein foundation models, one rule never changes: bench teams remember experimental hit rates, not offline benchmark curves.

Dry-lab compute earns trust only when it closes the wet-lab loop rapidly enough to inform the very next fermentation batch or assay plate. Pairing fast GPU genomics (2-hour Parabricks turnarounds), domain-matched 2B-8B foundation models, and structured RFDiffusion/Boltz pre-screening turns machine learning from a retrospective reporting layer into a core driver of experimental efficiency.
