/**
 * Structured Curriculum Vitae data rendered at `/cv`.
 *
 * Adding upcoming papers or patent filings:
 * - Prepend a new object to `PUBLICATIONS` or `PATENTS` using the optional
 *   `doi`, `url`, `patentNumber`, and `status` fields (no template edits needed).
 */

import { GOOGLE_SCHOLAR_URL } from '#lib/data/site.js';

export type CvStatus = 'Published' | 'Preprint' | 'Submitted' | 'Granted' | 'Pending';

export interface ExperienceEntry {
	title: string;
	company: string;
	period: string;
	scope?: string;
	image: string;
	imageAlt: string;
	bullets: string[];
}

export interface EducationEntry {
	degree: string;
	school: string;
	period: string;
	advisor?: string;
	focus?: string;
}

export interface ExecutiveMetric {
	value: string;
	label: string;
	detail: string;
	href?: string;
}

export interface ExecutiveProfile {
	headline: string;
	location: string;
	summary: string;
	metrics: ExecutiveMetric[];
}

export interface AdvisoryEngagement {
	eyebrow: string;
	title: string;
	description: string;
	areas: string[];
	emailHref: string;
}

export const CV_EXECUTIVE_PROFILE: ExecutiveProfile = {
	headline: 'Head of Bioinformatics & Machine Learning · PhD Chemical Biology',
	location: 'San Francisco Bay Area, CA',
	summary:
		'Biotech AI leader and hands-on computational scientist with 10+ years spanning wet-lab chemical biology, metabolomics, and production 2B–8B genomic & protein foundation models. Track record of architecting R&D data and ML platforms—from Brightseed Forager AI to Parabricks GPU genomics and Boltz/RFDiffusion antibody triage—that translate compute directly into experimentally validated molecules and granted IP.',
	metrics: [
		{
			value: '10+ yrs',
			label: 'Biotech & AI R&D',
			detail: 'Triplebar · Amyris · Hexagon · Brightseed · Mondelez'
		},
		{
			value: '2B–8B',
			label: 'Foundation Models',
			detail: 'Fungal Genome LM · Boltz · ESM · RFDiffusion'
		},
		{
			value: '3 Granted',
			label: 'US Patents',
			detail: '2 Patent Families · 1 Pending Continuation'
		},
		{
			value: '600+',
			label: 'Citations',
			detail: '13 Peer-Reviewed Articles · 3 Abstracts',
			href: GOOGLE_SCHOLAR_URL
		}
	]
};

export const ADVISORY_ENGAGEMENT: AdvisoryEngagement = {
	eyebrow: 'ADVISORY, LEADERSHIP & SPEAKING',
	title: 'Executive leadership, scientific advisory & technical diligence',
	description:
		'Open to conversations with biotech founders, R&D executives, and deep-tech investors on computational biology strategy, foundation model architecture, scientific advisory boards, technical diligence, and speaking.',
	areas: [
		'VP / Head of CompBio & AI',
		'Scientific Advisory Boards',
		'VC Technical Diligence',
		'Keynotes & Technical Talks'
	],
	emailHref: 'mailto:gchinonavarro@gmail.com?subject=Advisory%20%2F%20Leadership%20Inquiry'
};

export interface SkillGroup {
	category: string;
	items: string[];
}

export interface PatentRelatedFiling {
	label: string;
	number: string;
	status: CvStatus;
	url?: string;
}

export interface PatentEntry {
	title: string;
	authors: string;
	year: string;
	patentNumber?: string;
	status?: CvStatus;
	url?: string;
	assignee?: string;
	relatedFilings?: PatentRelatedFiling[];
}

export interface PublicationEntry {
	title: string;
	authors: string;
	info: string;
	doi?: string;
	url?: string;
	status?: CvStatus;
	kind?: 'article' | 'abstract';
	coFirst?: boolean;
}

/** Resolve the canonical external URL for a publication or patent entry. */
export function resolveEntryUrl(entry: { url?: string; doi?: string }): string | undefined {
	if (entry.url) return entry.url;
	if (entry.doi) return `https://doi.org/${entry.doi}`;
	return undefined;
}

export const EXPERIENCES: ExperienceEntry[] = [
	{
		title: 'Head of Bioinformatics and Machine Learning',
		company: 'Triplebar',
		period: 'January 2024 — Present',
		scope: 'Leadership · Team of 3 · 16-GPU multi-node training · 200+ WGS/wk',
		image: '/images/cv/triplebar.webp',
		imageAlt:
			'Delicate ivory fungal mycelium beside a titanium and quartz microfluidic sequencing flow cell on volcanic basalt',
		bullets: [
			'Mentor and lead a cross-functional team of 3 bioinformaticians and data scientists, establishing best practices for reproducible ML research and scalable pipeline development.',
			'Designed and trained 2B-parameter genome language model on 4,000 fungal genomes using multi-node distributed training (16 GPUs), achieving 15% improvement in variant effect prediction for strain engineering.',
			'Fine-tuned 8B foundation models for genotype-phenotype prediction, implementing custom PyTorch workflows with gradient checkpointing and mixed-precision training to optimize GPU memory utilization.',
			'Applied protein structure prediction (Boltz, ESM) and diffusion-based design (RFDiffusion) to develop naïve antibody screening strategies, reducing experimental screening costs by 40%.',
			'Architected cloud-native genomic analysis pipeline processing 200+ whole genomes weekly, reducing variant calling time from 72 to 2 hours using GATK and NVIDIA Parabricks on GCP Vertex AI.'
		]
	},
	{
		title: 'Data Scientist III',
		company: 'Amyris',
		period: 'December 2021 — December 2023',
		scope: 'Platform Architecture · Multi-omics infrastructure for 50+ R&D scientists',
		image: '/images/cv/amyris.webp',
		imageAlt:
			'Borosilicate glass bioreactor vessel with stainless steel fittings holding golden-amber fermentation broth with ascending micro-bubbles',
		bullets: [
			'Built end-to-end multi-omics data platform integrating genomics, proteomics, and metabolomics, enabling 50+ R&D scientists to identify candidate genes for metabolic pathway optimization.',
			'Developed unsupervised learning pipeline for metabolite clustering using dimensionality reduction (UMAP, t-SNE) and hierarchical clustering.',
			'Implemented automated feature extraction from mass spectrometry data using convolutional neural networks, achieving 92% accuracy in compound classification across 1,000+ metabolites.'
		]
	},
	{
		title: 'Senior Scientist, Computational Metabolomics',
		company: 'Hexagon Bio',
		period: 'March 2020 — November 2021',
		scope: 'Computational Metabolomics · 4+ TB LC-MS/MS · 5x discovery acceleration',
		image: '/images/cv/hexagon-bio.webp',
		imageAlt:
			'Brushed stainless steel LC-MS electrospray capillary tip emitting a fine backlit golden-terracotta aerosol mist into dark obsidian shadow',
		bullets: [
			'Developed high-throughput metabolomics pipeline processing 4+ TB of LC-MS/MS data, implementing a distributed computing framework that reduced analysis time from weeks to days.',
			'Built deep learning models for retention time prediction and spectral matching, improving compound identification accuracy by 35% compared to traditional database search methods.',
			'Collaborated with chemists to integrate computational predictions with experimental validation, accelerating the natural product discovery pipeline by 5x.'
		]
	},
	{
		title: 'Lead Scientist, Computational Metabolomics',
		company: 'Brightseed',
		period: 'February 2018 — February 2020',
		scope: 'Platform Co-Architect · Forager AI (100x throughput) · 50+ validated bioactives',
		image: '/images/cv/brightseed.webp',
		imageAlt:
			'Overhead flat-lay of dried medicinal botanical seeds, bark fragments, and three sealed borosilicate glass ampoules of warm amber essence on travertine limestone',
		bullets: [
			"Architected 'Forager' AI platform achieving 100x increase in phytonutrient identification throughput for 20,000+ compounds.",
			'Developed custom molecular fingerprinting and supervised learning models to identify 50+ novel bioactive molecules validated in vitro.',
			'Led research initiatives connecting computational predictions to experimental design, resulting in a granted US patent (US11647776B2), a pending US continuation, and 3 academic research collaborations.'
		]
	},
	{
		title: 'Senior Scientist, Mass Spectrometry Specialist',
		company: 'Mondelez International',
		period: 'January 2016 — January 2018',
		scope: 'Industrial Analytics · ML-driven QC across 3 global manufacturing sites',
		image: '/images/cv/mondelez.webp',
		imageAlt:
			'Concentric precision-machined brushed steel ion-lens apertures illuminated by a warm terracotta beam inside an analytical mass spectrometer chamber',
		bullets: [
			'Developed machine learning-based QC algorithms reducing mass spectrometry analysis time by 90% across 3 global manufacturing facilities.',
			'Implemented automated decision systems for real-time quality control at industrial scale.',
			'Built robust data pipelines processing high-throughput analytical chemistry data with statistical rigor and regulatory compliance.'
		]
	}
];

export const EDUCATION: EducationEntry[] = [
	{
		degree: 'Postdoctoral Researcher, IRACDA Fellow',
		school: 'University of California, San Diego',
		period: '2014 — 2015',
		advisor: 'Scripps Institution of Oceanography (CMBB) · Gerwick Lab',
		focus: 'Marine natural products & mass spectrometry metabolomics'
	},
	{
		degree: 'PhD in Chemistry, NSF GRFP Fellow',
		school: 'University of California, Santa Cruz',
		period: '2008 — 2013',
		advisor: 'Department of Chemistry & Biochemistry · Linington Lab',
		focus: 'Natural product discovery, phenotypic HTS & medicinal chemistry'
	},
	{
		degree: 'Bachelor of Science in Chemical Biology',
		school: 'University of California, Berkeley',
		period: '2004 — 2008',
		advisor: 'College of Chemistry · Trauner Lab (Undergraduate Research)',
		focus: 'Chemical biology & biomimetic synthesis'
	}
];

export const SKILLS: SkillGroup[] = [
	{
		category: 'Leadership & Biotech R&D Strategy',
		items: [
			'Bioinformatics & ML team leadership, mentoring & reproducible research standards',
			'Dry-lab to wet-lab validation loops for strain engineering & antibody triage',
			'R&D platform architecture (Forager AI, multi-omics, GPU genomics)',
			'Therapeutic & bioactive modalities: biologics, small molecules, natural products',
			'Patent strategy, external academic collaborations & scientific governance'
		]
	},
	{
		category: 'Foundation Models & AI Systems',
		items: [
			'Pre-training, fine-tuning, evaluation framework design',
			'Genomic & Protein Language Models (Evo2, ESM, Boltz)',
			'Diffusion Models (RFDiffusion) for antibody design',
			'Agentic AI workflows & multi-model tooling (Gemini, Claude, local Qwen LLMs)',
			'Distributed training (DDP, FSDP, Megatron-LM), Multi-GPU clusters, Blackwell architecture optimization'
		]
	},
	{
		category: 'Computational Biology',
		items: [
			'Variant calling (GATK, Parabricks), Genome assembly',
			'LC-MS/MS analysis (targeted & untargeted), Antibody design',
			'Biological Databases: NCBI, UniProt, PDB, MassIVE',
			'Chemistry: RDKit, molecular fingerprinting, SAR analysis'
		]
	},
	{
		category: 'Software & Infrastructure',
		items: [
			'Python, R, SQL, Bash, JavaScript, Java',
			'PyTorch, Lightning, BioNeMo (contributor), Scikit-learn',
			'Cloud: GCP (Vertex AI), AWS, Docker, Kubernetes',
			'DevOps: Git, CI/CD, reproducible workflows'
		]
	}
];

export const PATENTS: PatentEntry[] = [
	{
		title:
			'Extract, consumable product and method for enriching bioactive metabolite in an extract',
		authors: 'Chae, L. H., Flatt, J., Herrmann, A. M., Navarro, G., Ochoa, J. L.',
		year: '2023',
		patentNumber: 'US11647776B2',
		status: 'Granted',
		assignee: 'Brightseed, Inc.',
		url: 'https://patents.google.com/patent/US11647776B2/en',
		relatedFilings: [
			{
				label: 'US Continuation',
				number: 'US App. 18/316,662',
				status: 'Pending'
			},
			{
				label: 'PCT Filing',
				number: 'WO2021096813A1',
				status: 'Published',
				url: 'https://patents.google.com/patent/WO2021096813A1/en'
			}
		]
	},
	{
		title:
			'Methods for making and using novel semi-synthetic small molecules for the treatment parasitic disease',
		authors: 'Roger R Linington, Gabriel Navarro, Khanitha Pudhom, James McKerrow',
		year: '2016',
		patentNumber: 'US9290474B2',
		status: 'Granted',
		assignee: 'The Regents of the University of California',
		url: 'https://patents.google.com/patent/US9290474B2/en'
	},
	{
		title: 'Semi-synthetic small molecules for the treatment parasitic disease',
		authors: 'Roger Linington, Gabriel Navarro, Khanitha Pudhom, James McKerrow',
		year: '2015',
		patentNumber: 'US8946455B2',
		status: 'Granted',
		assignee: 'The Regents of the University of California',
		url: 'https://patents.google.com/patent/US8946455B2/en'
	}
];

export const PUBLICATIONS: PublicationEntry[] = [
	{
		title:
			'Tau oligomers modulate synapse fate by eliciting progressive bipartite synapse dysregulation and synapse loss',
		authors:
			'Pareja-Navarro, K. A., King, C. D., Kauwe, G., Ngwala, Y. Y., Lokitiyakul, D., Wong, I., Vira, A., Liu, Y., Chen, J. H., Sharma, M., Navarro, G., Malak, O., Zhou, C., Schilling, B., Tracy, T. E.',
		info: 'Molecular Neurodegeneration, 21(1), 2026',
		doi: '10.1186/s13024-026-00928-2',
		url: 'https://doi.org/10.1186/s13024-026-00928-2',
		status: 'Published',
		kind: 'article'
	},
	{
		title:
			'Portobelamides A and B and caciqueamide, cytotoxic peptidic natural products from a Caldora sp. marine cyanobacterium',
		authors:
			'Demirkiran, O., Almaliti, J., Leao, T., Navarro, G., Byrum, T., Valeriote, F. A., Gerwick, L., Gerwick, W. H.',
		info: 'Journal of Natural Products, 84(8), 2081-2093, 2021',
		doi: '10.1021/acs.jnatprod.0c01383',
		kind: 'article'
	},
	{
		title:
			'Evaluating nitrogen-containing biosynthetic products produced by saltwater culturing of several California littoral zone Gram-negative bacteria',
		authors:
			'Lorig-Roach, N., Still, P. C., Coppage, D., Compton, J. E., Crews, M. S., Navarro, G., Tenney, K., Crews, P.',
		info: 'Journal of Natural Products, 80(8), 2304-2310, 2017',
		doi: '10.1021/acs.jnatprod.7b00302',
		kind: 'article'
	},
	{
		title:
			'Biofilm formation and detachment in Gram-negative pathogens is modulated by select bile acids',
		authors:
			'Sanchez, L. M., Cheng, A. T., Warner, C. J. A., Townsley, L., Peach, K. C., Navarro, G., Shikuma, N. J., Bray, W. M., Riener, R. M., Yildiz, F. H.',
		info: 'PLoS One, 11(3), e0149603, 2016',
		doi: '10.1371/journal.pone.0149603',
		kind: 'article'
	},
	{
		title:
			'Kalkipyrone B, a marine cyanobacterial γ-pyrone possessing cytotoxic and anti-fungal activities',
		authors:
			'Bertin, M. J., Demirkiran, O., Navarro, G., Moss, N. A., Lee, J., Goldgof, G. M., Vigil, E., Winzeler, E. A., Valeriote, F. A., Gerwick, W. H.',
		info: 'Phytochemistry, 122, 113-118, 2016',
		doi: '10.1016/j.phytochem.2015.11.011',
		kind: 'article'
	},
	{
		title:
			'Salinipostins A–K, long-chain bicyclic phosphotriesters as a potent and selective antimalarial chemotype',
		authors: 'Schulze, C. J.‡, Navarro, G.‡, Ebert, D., DeRisi, J., Linington, R. G.',
		info: 'The Journal of Organic Chemistry, 80(3), 1312-1320, 2015',
		doi: '10.1021/jo5024409',
		kind: 'article',
		coFirst: true
	},
	{
		title: 'Abyssomicin 2 reactivates latent HIV-1 by a PKC- and HDAC-independent mechanism',
		authors:
			'León, B.‡, Navarro, G.‡, Dickey, B. J., Stepan, G., Tsai, A., Jones, G. S., Morales, M. E., Barnes, T., Ahmadyar, S., Tsiang, M., Geleziunas, R., Cihlar, T., Pagratis, N., Tian, Y., Yu, H., Linington, R. G.',
		info: 'Organic Letters, 17(2), 262-265, 2015',
		doi: '10.1021/ol503349y',
		kind: 'article',
		coFirst: true
	},
	{
		title: 'Isolation of polycavernoside D from a marine cyanobacterium',
		authors:
			'Navarro, G., Cummings, M. E., Lee, J., Moss, N., Glukhov, E., Valeriote, F. A., Gerwick, L., Gerwick, W. H.',
		info: 'Environmental Science & Technology Letters, 2(7), 166-170, 2015',
		doi: '10.1021/acs.estlett.5b00116',
		kind: 'article'
	},
	{
		title: 'Mass spectrometry tools for screening of marine cyanobacterial natural products',
		authors:
			'Knaan, T. L., Garg, N., Peng, Y., Alexandrov, T., Navarro, G., Glukhov, E., Gerwick, L., Gerwick, W. H., Dorrestein, P. C.',
		info: 'Planta Medica, 81(11), PQ6, 2015',
		doi: '10.1055/s-0035-1556340',
		kind: 'abstract'
	},
	{
		title: 'Honaucin A, mechanism of action and role as a potential cancer prevention agent',
		authors:
			'Gerwick, L., Mascuch, S. J., Navarro, G., Boudreau, P., Carland, T. M., Gaasterland, T., Gerwick, W. H.',
		info: 'Planta Medica, 81(11), PW2, 2015',
		doi: '10.1055/s-0035-1556430',
		kind: 'abstract'
	},
	{
		title:
			'Image-based 384-well high-throughput screening method for the discovery of skyllamycins A to C as biofilm inhibitors and inducers of biofilm detachment in Pseudomonas aeruginosa',
		authors:
			'Navarro, G., Cheng, A. T., Peach, K. C., Bray, W. M., Bernan, V. S., Yildiz, F. H., Linington, R. G.',
		info: 'Antimicrobial Agents and Chemotherapy, 58(2), 1092-1099, 2014',
		doi: '10.1128/aac.01781-13',
		kind: 'article'
	},
	{
		title:
			'Hit-to-lead development of the chamigrane endoperoxide merulin A for the treatment of African sleeping sickness',
		authors:
			'Navarro, G., Chokpaiboon, S., De Muylder, G., Bray, W. M., Nisam, S. C., McKerrow, J. H., Pudhom, K., Linington, R. G.',
		info: 'PLoS ONE, 7(9), e46172, 2012',
		doi: '10.1371/journal.pone.0046172',
		kind: 'article'
	},
	{
		title:
			'An image-based 384-well high-throughput screening method for phenotypic discovery of biofilm inhibitors in Pseudomonas aeruginosa',
		authors: 'Navarro, G., Peach, K. C., Cheng, A., Bray, W. M., Yildiz, F. H., Linington, R. G.',
		info: 'Planta Medica, 78(11), PD145, 2012',
		doi: '10.1055/s-0032-1320503',
		kind: 'abstract'
	},
	{
		title:
			'Versatile Method for the Detection of Covalently Bound Substrates on Solid Supports by DART Mass Spectrometry',
		authors:
			'Sanchez, L. M., Curtis, M. E., Bracamonte, B. E., Kurita, K. L., Navarro, G., Sparkman, O. D., Linington, R. G.',
		info: 'Organic Letters, 13(15), 3770-3773, 2011',
		doi: '10.1021/ol201404v',
		kind: 'article'
	},
	{
		title:
			'Highlights of marine invertebrate-derived biosynthetic products: Their biomedical potential and possible production by microbial associants',
		authors:
			'Radjasa, O. K., Vaske, Y. M., Navarro, G., Vervoort, H. C., Tenney, K., Linington, R. G., Crews, P.',
		info: 'Bioorganic & Medicinal Chemistry, 19(22), 6658-6674, 2011',
		doi: '10.1016/j.bmc.2011.07.017',
		kind: 'article'
	},
	{
		title: 'Biomimetic synthesis of the shimalactones',
		authors: 'Sofiyev, V., Navarro, G., Trauner, D.',
		info: 'Organic Letters, 10(1), 149-152, 2008',
		doi: '10.1021/ol702806v',
		kind: 'article'
	}
];
