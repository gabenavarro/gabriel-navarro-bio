---
id: e641a543-88bf-4623-a02a-d6216540015f
title: 'Breaking Free from Context Limits: Recursive Language Models Explained'
date: '2026-01-20T00:00:00Z'
category: paper-note
featured: false
draft: false
tags:
- journal club
- machine learning
- arxiv
- language models
description: Zhang, Kraska, and Khattab store 10M-token prompts inside a Python REPL so an LLM can filter, chunk, and issue recursive sub-calls, beating base GPT-5 across BrowseComp+ and OOLONG-Pairs.
image: /images/blogs/breaking-free-from-context-limits-recursive-language-models-explained.webp
coverAspect: square
coverCaption: 'ARXIV:2512.24601 FIG. 1 · GPT-5 VS RLM(GPT-5) ACCURACY (8K-1M TOKENS)'
type: note
---
# Breaking Free from Context Limits: Recursive Language Models Explained

**How MIT researchers taught AI to handle million-token prompts by treating them as external data**

*Based on "Recursive Language Models" by Zhang, Kraska & Khattab (MIT CSAIL, 2025)*

---

## The Context Window Problem

Imagine trying to read a book, but you can only look at 2-3 pages at a time. Now imagine trying to answer complex questions about that entire book. This is essentially the challenge modern AI models face with their limited "context windows."

Even the most advanced models like GPT-5 struggle with this fundamental limitation. As shown in groundbreaking research from MIT, when you feed these models longer and longer text, their performance doesn't just plateau—it **degrades dramatically**. The researchers call this phenomenon "context rot."

But what if we could fundamentally rethink how AI handles long documents? That's exactly what Recursive Language Models (RLMs) do.

### The Big Idea

Instead of cramming everything into the AI's limited memory, RLMs treat long prompts as **external data**—like files on a hard drive that can be programmatically examined, chunked, and processed piece by piece through recursive calls.

<svg class="iso-svg" viewBox="0 0 720 290" xmlns="http://www.w3.org/2000/svg" font-family="Geist Sans, system-ui, sans-serif" font-size="12" role="img" aria-labelledby="b18-f1-title">
  <title id="b18-f1-title">Traditional LLM context window bottleneck versus RLM external environment</title>
  <defs>
    <marker id="b18-f1-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="var(--fig-axis)"/></marker>
    <marker id="b18-f1-t" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="var(--fig-teal)"/></marker>
  </defs>
  <text x="360" y="26" text-anchor="middle" font-size="14.5" font-weight="600" fill="var(--fig-ink)">Traditional Context Window vs Recursive Language Model</text>
  <text x="360" y="44" text-anchor="middle" font-size="10.5" fill="var(--fig-ink-muted)">Zhang, Kraska &amp; Khattab (MIT CSAIL, arXiv:2512.24601)</text>
  <rect x="32.0" y="62.0" width="656.0" height="86.0" rx="8.0" fill="var(--fig-coral-soft)" stroke="var(--fig-coral-border)" stroke-width="1.2"/>
  <text x="48.0" y="82.0" text-anchor="start" font-size="11" font-weight="600" fill="var(--fig-coral)">Traditional LLM (Direct Prompt)</text>
  <rect x="48.0" y="92.0" width="170.0" height="44.0" rx="6.0" fill="var(--fig-surface)" stroke="var(--fig-slate-border)" stroke-width="1.2"/>
  <text x="133.0" y="111.0" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--fig-ink)">Entire Prompt</text>
  <text x="133.0" y="126.0" text-anchor="middle" font-size="9" font-weight="400" fill="var(--fig-ink-muted)">10M tokens stuffed in</text>
  <rect x="260.0" y="92.0" width="194.0" height="44.0" rx="6.0" fill="var(--fig-surface)" stroke="var(--fig-slate-border)" stroke-width="1.2"/>
  <text x="357.0" y="111.0" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--fig-ink)">Neural Network</text>
  <text x="357.0" y="126.0" text-anchor="middle" font-size="9" font-weight="400" fill="var(--fig-ink-muted)">272K context overloaded</text>
  <rect x="496.0" y="92.0" width="174.0" height="44.0" rx="6.0" fill="var(--fig-coral-soft)" stroke="var(--fig-coral-border)" stroke-width="1.2"/>
  <text x="583.0" y="111.0" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--fig-ink)">Answer</text>
  <text x="583.0" y="126.0" text-anchor="middle" font-size="9" font-weight="400" fill="var(--fig-ink-muted)">Context rot / truncation</text>
  <line x1="218.0" y1="114.0" x2="258.0" y2="114.0" stroke="var(--fig-axis)" stroke-width="1.4" marker-end="url(#b18-f1-a)"/>
  <line x1="454.0" y1="114.0" x2="494.0" y2="114.0" stroke="var(--fig-axis)" stroke-width="1.4" marker-end="url(#b18-f1-a)"/>
  <rect x="32.0" y="166.0" width="656.0" height="108.0" rx="8.0" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="1.2"/>
  <text x="48.0" y="186.0" text-anchor="start" font-size="11" font-weight="600" fill="var(--fig-teal)">Recursive Language Model (External Environment)</text>
  <rect x="48.0" y="198.0" width="148.0" height="58.0" rx="6.0" fill="var(--fig-surface)" stroke="var(--fig-slate-border)" stroke-width="1.2"/>
  <text x="122.0" y="222.0" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--fig-ink)">REPL Context</text>
  <text x="122.0" y="238.0" text-anchor="middle" font-size="9" font-weight="400" fill="var(--fig-ink-muted)">prompt stored as var</text>
  <rect x="224.0" y="198.0" width="148.0" height="58.0" rx="6.0" fill="var(--fig-petrol-soft)" stroke="var(--fig-petrol-border)" stroke-width="1.2"/>
  <text x="298.0" y="222.0" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--fig-ink)">Root LLM</text>
  <text x="298.0" y="238.0" text-anchor="middle" font-size="9" font-weight="400" fill="var(--fig-ink-muted)">writes slice code</text>
  <rect x="400.0" y="198.0" width="148.0" height="58.0" rx="6.0" fill="var(--fig-chartreuse-soft)" stroke="var(--fig-chartreuse-border)" stroke-width="1.2"/>
  <text x="474.0" y="222.0" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--fig-ink)">Sub-LLM Calls</text>
  <text x="474.0" y="238.0" text-anchor="middle" font-size="9" font-weight="400" fill="var(--fig-ink-muted)">recursive on chunks</text>
  <rect x="576.0" y="198.0" width="98.0" height="58.0" rx="6.0" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="1.2"/>
  <text x="625.0" y="222.0" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--fig-ink)">Synthesize</text>
  <text x="625.0" y="238.0" text-anchor="middle" font-size="9" font-weight="400" fill="var(--fig-ink-muted)">full fidelity</text>
  <line x1="196.0" y1="227.0" x2="222.0" y2="227.0" stroke="var(--fig-teal)" stroke-width="1.4" marker-end="url(#b18-f1-t)"/>
  <line x1="372.0" y1="227.0" x2="398.0" y2="227.0" stroke="var(--fig-teal)" stroke-width="1.4" marker-end="url(#b18-f1-t)"/>
  <line x1="548.0" y1="227.0" x2="574.0" y2="227.0" stroke="var(--fig-teal)" stroke-width="1.4" marker-end="url(#b18-f1-t)"/>
</svg>

### Key Takeaways

- **Context rot is real**: Even frontier models degrade significantly as context grows
- **RLMs scale 100x**: Handle inputs **two orders of magnitude** beyond context windows
- **Better performance**: Outperform base models by double-digit percentages even on shorter prompts
- **Cost-effective**: Comparable or cheaper cost per query vs. naive approaches

---

## How RLMs Work: The Architecture

The brilliance of RLMs lies in their simplicity. Instead of feeding a massive prompt directly into the neural network, RLMs:

1. **Load the prompt as a variable** in a Python REPL environment
2. **Give the LLM tools** to programmatically examine this data
3. **Enable recursive sub-queries** where the LLM can call itself on smaller chunks
4. **Iterate until solved** with full execution feedback

### The REPL-Based Architecture

<svg class="iso-svg" viewBox="0 0 720 260" xmlns="http://www.w3.org/2000/svg" font-family="Geist Sans, system-ui, sans-serif" font-size="12" role="img" aria-labelledby="b18-f2-title">
  <title id="b18-f2-title">RLM four-step execution loop with iterative REPL sub-calls</title>
  <defs>
    <marker id="b18-f2-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="var(--fig-axis)"/></marker>
    <marker id="b18-f2-t" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="var(--fig-teal)"/></marker>
  </defs>
  <text x="360" y="26" text-anchor="middle" font-size="14.5" font-weight="600" fill="var(--fig-ink)">RLM Execution Loop</text>
  <text x="360" y="44" text-anchor="middle" font-size="10.5" fill="var(--fig-ink-muted)">Programmatic inspection, chunk decomposition, recursive sub-calls, and final synthesis</text>
  <rect x="36.0" y="94.0" width="134.0" height="72.0" rx="8.0" fill="var(--fig-surface)" stroke="var(--fig-slate-border)" stroke-width="1.2"/>
  <text x="103.0" y="123.0" text-anchor="middle" font-size="11" font-weight="600" fill="var(--fig-ink)">1. Load REPL</text>
  <text x="103.0" y="142.0" text-anchor="middle" font-size="8.8" font-weight="400" fill="var(--fig-ink-muted)" font-family="Geist Mono, monospace">context = load_prompt()</text>
  <rect x="208.0" y="94.0" width="134.0" height="72.0" rx="8.0" fill="var(--fig-petrol-soft)" stroke="var(--fig-petrol-border)" stroke-width="1.2"/>
  <text x="275.0" y="123.0" text-anchor="middle" font-size="11" font-weight="600" fill="var(--fig-ink)">2. Probe / Slice</text>
  <text x="275.0" y="142.0" text-anchor="middle" font-size="8.8" font-weight="400" fill="var(--fig-ink-muted)" font-family="Geist Mono, monospace">regex · chunks · peek()</text>
  <rect x="380.0" y="94.0" width="134.0" height="72.0" rx="8.0" fill="var(--fig-coral-soft)" stroke="var(--fig-coral-border)" stroke-width="1.2"/>
  <text x="447.0" y="123.0" text-anchor="middle" font-size="11" font-weight="600" fill="var(--fig-ink)">3. Recurse</text>
  <text x="447.0" y="142.0" text-anchor="middle" font-size="8.8" font-weight="400" fill="var(--fig-ink-muted)" font-family="Geist Mono, monospace">llm_query(chunk_i)</text>
  <rect x="552.0" y="94.0" width="134.0" height="72.0" rx="8.0" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="1.2"/>
  <text x="619.0" y="123.0" text-anchor="middle" font-size="11" font-weight="600" fill="var(--fig-ink)">4. Return Final</text>
  <text x="619.0" y="142.0" text-anchor="middle" font-size="8.8" font-weight="400" fill="var(--fig-ink-muted)" font-family="Geist Mono, monospace">FINAL_VAR(answer)</text>
  <line x1="170.0" y1="130.0" x2="206.0" y2="130.0" stroke="var(--fig-teal)" stroke-width="1.6" marker-end="url(#b18-f2-t)"/>
  <line x1="302.0" y1="130.0" x2="378.0" y2="130.0" stroke="var(--fig-teal)" stroke-width="1.6" marker-end="url(#b18-f2-t)"/>
  <line x1="474.0" y1="130.0" x2="550.0" y2="130.0" stroke="var(--fig-teal)" stroke-width="1.6" marker-end="url(#b18-f2-t)"/>
  <path d="M 447 166 L 447 210 L 275 210 L 275 168" fill="none" stroke="var(--fig-peach)" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#b18-f2-a)"/>
  <rect x="294.0" y="198.0" width="134.0" height="24.0" rx="12.0" fill="var(--fig-peach-soft)" stroke="var(--fig-peach-border)" stroke-width="1.2"/>
  <text x="361.0" y="213.5" text-anchor="middle" font-size="9.5" font-weight="600" fill="var(--fig-peach)">Iterate until resolved</text>
  <text x="360.0" y="244.0" text-anchor="middle" font-size="9.5" font-weight="400" fill="var(--fig-ink-muted)" font-family="Geist Mono, monospace">Only concise intermediate variables enter the root LLM&#x27;s context window</text>
</svg>

### Implementation Example

Here's how you might implement a simple RLM-style processor:

```python
from typing import Callable, Any


class SimpleRLM:
    """A simplified RLM that processes long documents recursively."""

    def __init__(self, llm_call: Callable[[str], str], chunk_size: int = 5000):
        """
        Args:
            llm_call: Function that calls an LLM with a prompt
            chunk_size: Max characters to process in one sub-call
        """
        self.llm_call = llm_call
        self.chunk_size = chunk_size

    def process(self, prompt: str, context: str) -> str:
        """
        Process a long context recursively.

        Args:
            prompt: The question to answer
            context: The (potentially huge) document

        Returns:
            The final answer
        """
        # If context is small enough, process directly
        if len(context) < self.chunk_size:
            return self.llm_call(f"{prompt}\n\nContext: {context}")

        # Otherwise, chunk and recursively process
        chunks = self._smart_chunk(context, self.chunk_size)
        sub_answers = []

        for i, chunk in enumerate(chunks):
            # Recursive sub-query on each chunk
            sub_prompt = f"""Extract information relevant to: {prompt}

This is chunk {i + 1} of {len(chunks)}. Only extract relevant info."""

            sub_answer = self.llm_call(f"{sub_prompt}\n\n{chunk}")
            sub_answers.append(sub_answer)

        # Aggregate results
        aggregation_prompt = f"""Original question: {prompt}

I've processed {len(chunks)} chunks. Here are the findings:

{chr(10).join(f"Chunk {i + 1}: {ans}" for i, ans in enumerate(sub_answers))}

Synthesize these to answer the original question."""

        return self.llm_call(aggregation_prompt)

    def _smart_chunk(self, text: str, max_size: int) -> list[str]:
        """Split text at paragraph boundaries when possible."""
        paragraphs = text.split("\n\n")
        chunks = []
        current_chunk = []
        current_size = 0

        for para in paragraphs:
            para_size = len(para)
            if current_size + para_size > max_size and current_chunk:
                chunks.append("\n\n".join(current_chunk))
                current_chunk = [para]
                current_size = para_size
            else:
                current_chunk.append(para)
                current_size += para_size

        if current_chunk:
            chunks.append("\n\n".join(current_chunk))

        return chunks


# Example usage:
def mock_llm(prompt: str) -> str:
    """Placeholder for actual LLM API call."""
    return "Extracted relevant info..."


rlm = SimpleRLM(llm_call=mock_llm, chunk_size=5000)
answer = rlm.process(
    prompt="What are the key findings about protein folding?",
    context=ten_million_character_biology_paper,  # Can handle this!
)
```

### Key Takeaways

- **REPL environment** lets the LLM programmatically explore data
- **Recursive sub-calls** break problems into manageable pieces
- **Code execution** provides precise control over chunking and filtering
- **Stateful processing** maintains context across recursive calls through variables

---

## The Results: 100x Scale, Better Performance

The MIT team tested RLMs on four challenging benchmarks with dramatically different complexity profiles:

### Performance Across Scales

<svg class="iso-svg" viewBox="0 0 720 322" xmlns="http://www.w3.org/2000/svg" font-family="Geist Sans, system-ui, sans-serif" font-size="12" role="img" aria-labelledby="b18-f3-title">
  <title id="b18-f3-title">Performance versus context length comparing Base GPT-5 and RLM(GPT-5)</title>
  <text x="360" y="26" text-anchor="middle" font-size="14.5" font-weight="600" fill="var(--fig-ink)">Performance vs Context Length (GPT-5 vs RLM)</text>
  <text x="360" y="44" text-anchor="middle" font-size="10.5" fill="var(--fig-ink-muted)">arXiv:2512.24601 Fig. 1 · Base GPT-5 hits 272K context wall; RLM scales past 1M tokens</text>
  <text x="196" y="64" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--fig-coral)">Base GPT-5 (272K limit)</text>
  <line x1="54.0" y1="258.0" x2="340.0" y2="258.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="47.0" y="261.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">0%</text>
  <line x1="54.0" y1="213.7" x2="340.0" y2="213.7" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="47.0" y="217.2" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">25%</text>
  <line x1="54.0" y1="169.4" x2="340.0" y2="169.4" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="47.0" y="172.9" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">50%</text>
  <line x1="54.0" y1="125.1" x2="340.0" y2="125.1" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="47.0" y="128.6" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">75%</text>
  <line x1="54.0" y1="80.9" x2="340.0" y2="80.9" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="47.0" y="84.4" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">100%</text>
  <line x1="54.0" y1="258.0" x2="54.0" y2="262.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="54.0" y="274.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">8K</text>
  <line x1="135.7" y1="258.0" x2="135.7" y2="262.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="135.7" y="274.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">32K</text>
  <line x1="217.4" y1="258.0" x2="217.4" y2="262.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="217.4" y="274.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">128K</text>
  <line x1="299.1" y1="258.0" x2="299.1" y2="262.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="299.1" y="274.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">512K</text>
  <line x1="340.0" y1="258.0" x2="340.0" y2="262.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="340.0" y="274.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">1M</text>
  <line x1="54.0" y1="72.0" x2="54.0" y2="258.0" stroke="var(--fig-axis)" stroke-width="1.2"/>
  <line x1="54.0" y1="258.0" x2="340.0" y2="258.0" stroke="var(--fig-axis)" stroke-width="1.2"/>
  <text x="197.0" y="290.0" text-anchor="middle" font-size="10.5" font-weight="500" fill="var(--fig-ink-secondary)">Input context length (log)</text>
  <rect x="261.6" y="72" width="78.4" height="186" fill="var(--fig-coral-soft)"/>
  <path d="M54.0,82.6 L94.9,82.6 L135.7,82.6 L176.6,82.6 L217.4,82.6 L258.3,82.6" fill="none" stroke="var(--fig-slate)" stroke-width="2.1" stroke-dasharray="4 3"/>
  <path d="M54.0,95.0 L94.9,121.6 L135.7,173.0 L176.6,181.8 L217.4,183.6 L258.3,206.6" fill="none" stroke="var(--fig-peach)" stroke-width="2.1"/>
  <path d="M54.0,114.5 L94.9,160.6 L135.7,250.9 L176.6,254.5 L217.4,257.1 L258.3,257.6" fill="none" stroke="var(--fig-coral)" stroke-width="2.1"/>
  <text x="296.0" y="134.0" text-anchor="middle" font-size="9" font-weight="600" fill="var(--fig-coral)" font-family="Geist Mono, monospace">Beyond</text>
  <text x="296.0" y="148.0" text-anchor="middle" font-size="9" font-weight="600" fill="var(--fig-coral)" font-family="Geist Mono, monospace">272K</text>
  <text x="536" y="64" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--fig-teal)">RLM (GPT-5, depth = 1)</text>
  <line x1="394.0" y1="258.0" x2="680.0" y2="258.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="387.0" y="261.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">0%</text>
  <line x1="394.0" y1="213.7" x2="680.0" y2="213.7" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="387.0" y="217.2" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">25%</text>
  <line x1="394.0" y1="169.4" x2="680.0" y2="169.4" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="387.0" y="172.9" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">50%</text>
  <line x1="394.0" y1="125.1" x2="680.0" y2="125.1" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="387.0" y="128.6" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">75%</text>
  <line x1="394.0" y1="80.9" x2="680.0" y2="80.9" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="387.0" y="84.4" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">100%</text>
  <line x1="394.0" y1="258.0" x2="394.0" y2="262.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="394.0" y="274.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">8K</text>
  <line x1="475.7" y1="258.0" x2="475.7" y2="262.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="475.7" y="274.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">32K</text>
  <line x1="557.4" y1="258.0" x2="557.4" y2="262.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="557.4" y="274.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">128K</text>
  <line x1="639.1" y1="258.0" x2="639.1" y2="262.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="639.1" y="274.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">512K</text>
  <line x1="680.0" y1="258.0" x2="680.0" y2="262.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="680.0" y="274.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">1M</text>
  <line x1="394.0" y1="72.0" x2="394.0" y2="258.0" stroke="var(--fig-axis)" stroke-width="1.2"/>
  <line x1="394.0" y1="258.0" x2="680.0" y2="258.0" stroke="var(--fig-axis)" stroke-width="1.2"/>
  <text x="537.0" y="290.0" text-anchor="middle" font-size="10.5" font-weight="500" fill="var(--fig-ink-secondary)">Input context length (log)</text>
  <rect x="601.6" y="72" width="78.4" height="186" fill="var(--fig-teal-soft)"/>
  <path d="M394.0,82.6 L434.9,82.6 L475.7,82.6 L516.6,82.6 L557.4,82.6 L598.3,82.6 L639.1,82.6 L680.0,82.6" fill="none" stroke="var(--fig-slate)" stroke-width="2.1" stroke-dasharray="4 3"/>
  <path d="M394.0,128.7 L434.9,151.7 L475.7,158.8 L516.6,139.3 L557.4,158.8 L598.3,165.9 L639.1,169.4 L680.0,174.7" fill="none" stroke="var(--fig-teal)" stroke-width="2.1"/>
  <path d="M394.0,109.2 L434.9,126.9 L475.7,151.7 L516.6,155.3 L557.4,160.6 L598.3,167.7 L639.1,173.0 L680.0,176.5" fill="none" stroke="var(--fig-chartreuse)" stroke-width="2.1"/>
  <line x1="200" y1="305" x2="216" y2="305" stroke="var(--fig-slate)" stroke-width="2.2"/>
  <text x="220" y="308.5" font-size="9" fill="var(--fig-ink-muted)">S-NIAH</text>
  <line x1="290" y1="305" x2="306" y2="305" stroke="var(--fig-teal)" stroke-width="2.2"/>
  <text x="310" y="308.5" font-size="9" fill="var(--fig-ink-muted)">OOLONG</text>
  <line x1="385" y1="305" x2="401" y2="305" stroke="var(--fig-chartreuse)" stroke-width="2.2"/>
  <text x="405" y="308.5" font-size="9" fill="var(--fig-ink-muted)">OOLONG-Pairs (RLM)</text>
  <line x1="530" y1="305" x2="546" y2="305" stroke="var(--fig-coral)" stroke-width="2.2"/>
  <text x="550" y="308.5" font-size="9" fill="var(--fig-ink-muted)">OOLONG-Pairs (GPT-5)</text>
</svg>

### Benchmark Results

| Task | Complexity | RLM(GPT-5) | Base GPT-5 | Improvement |
|------|-----------|------------|------------|-------------|
| **CodeQA** | Code understanding | 62% | 24%* | **+158%** |
| **BrowseComp+** | Multi-doc research | 91% | 0%* | **Enables task** |
| **OOLONG** | Dense aggregation | 56.5% | 44% | **+28%** |
| **OOLONG-Pairs** | Quadratic pairs | 58% | 0.04% | **+145,000%** |

*Base model exceeded context limit

### Cost Efficiency

<svg class="iso-svg" viewBox="0 0 720 282" xmlns="http://www.w3.org/2000/svg" font-family="Geist Sans, system-ui, sans-serif" font-size="12" role="img" aria-labelledby="b18-f4-title">
  <title id="b18-f4-title">Accuracy and cost per query across CodeQA, BrowseComp+, and OOLONG benchmarks</title>
  <text x="360" y="26" text-anchor="middle" font-size="14.5" font-weight="600" fill="var(--fig-ink)">Accuracy &amp; Cost/Query Across Long-Context Benchmarks</text>
  <text x="360" y="44" text-anchor="middle" font-size="10.5" fill="var(--fig-ink-muted)">Mean ± Std USD per query · RLM achieves highest accuracy across all three tasks</text>
  <rect x="34.0" y="62.0" width="206.0" height="202.0" rx="8.0" fill="var(--fig-surface)" stroke="var(--fig-slate-border)" stroke-width="1.2"/>
  <text x="137.0" y="82.0" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--fig-ink)">CodeQA (23K–4.2M)</text>
  <text x="46" y="115" font-size="9.5" fill="var(--fig-ink-secondary)">Base GPT-5</text>
  <rect x="110" y="105" width="116" height="14" rx="3" fill="var(--fig-surface-alt)"/>
  <rect x="110" y="105" width="27.8" height="14" rx="3" fill="var(--fig-slate-soft)" stroke="var(--fig-slate)" stroke-width="1.2"/>
  <text x="110" y="130" font-family="Geist Mono, monospace" font-size="8.8" fill="var(--fig-ink-muted)">24% · $0.13/q</text>
  <text x="46" y="153" font-size="9.5" fill="var(--fig-ink-secondary)">CodeAct</text>
  <rect x="110" y="143" width="116" height="14" rx="3" fill="var(--fig-surface-alt)"/>
  <rect x="110" y="143" width="25.5" height="14" rx="3" fill="var(--fig-peach-soft)" stroke="var(--fig-peach)" stroke-width="1.2"/>
  <text x="110" y="168" font-family="Geist Mono, monospace" font-size="8.8" fill="var(--fig-ink-muted)">22% · $0.06/q</text>
  <text x="46" y="191" font-size="9.5" fill="var(--fig-ink-secondary)">Summary</text>
  <rect x="110" y="181" width="116" height="14" rx="3" fill="var(--fig-surface-alt)"/>
  <rect x="110" y="181" width="67.3" height="14" rx="3" fill="var(--fig-petrol-soft)" stroke="var(--fig-petrol)" stroke-width="1.2"/>
  <text x="110" y="206" font-family="Geist Mono, monospace" font-size="8.8" fill="var(--fig-ink-muted)">58% · $1.31/q</text>
  <text x="46" y="229" font-size="9.5" fill="var(--fig-ink-secondary)">RLM</text>
  <rect x="110" y="219" width="116" height="14" rx="3" fill="var(--fig-surface-alt)"/>
  <rect x="110" y="219" width="71.9" height="14" rx="3" fill="var(--fig-teal-soft)" stroke="var(--fig-teal)" stroke-width="1.2"/>
  <text x="110" y="244" font-family="Geist Mono, monospace" font-size="8.8" fill="var(--fig-ink-muted)">62% · $0.11/q</text>
  <rect x="260.0" y="62.0" width="206.0" height="202.0" rx="8.0" fill="var(--fig-surface)" stroke="var(--fig-slate-border)" stroke-width="1.2"/>
  <text x="363.0" y="82.0" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--fig-ink)">BrowseComp+ (6–11M)</text>
  <text x="272" y="115" font-size="9.5" fill="var(--fig-ink-secondary)">Base GPT-5</text>
  <rect x="336" y="105" width="116" height="14" rx="3" fill="var(--fig-surface-alt)"/>
  <rect x="336" y="105" width="3.0" height="14" rx="3" fill="var(--fig-coral-soft)" stroke="var(--fig-coral)" stroke-width="1.2"/>
  <text x="336" y="130" font-family="Geist Mono, monospace" font-size="8.8" fill="var(--fig-ink-muted)">0% · N/A/q</text>
  <text x="272" y="153" font-size="9.5" fill="var(--fig-ink-secondary)">CodeAct</text>
  <rect x="336" y="143" width="116" height="14" rx="3" fill="var(--fig-surface-alt)"/>
  <rect x="336" y="143" width="59.2" height="14" rx="3" fill="var(--fig-peach-soft)" stroke="var(--fig-peach)" stroke-width="1.2"/>
  <text x="336" y="168" font-family="Geist Mono, monospace" font-size="8.8" fill="var(--fig-ink-muted)">51% · $0.71/q</text>
  <text x="272" y="191" font-size="9.5" fill="var(--fig-ink-secondary)">Summary</text>
  <rect x="336" y="181" width="116" height="14" rx="3" fill="var(--fig-surface-alt)"/>
  <rect x="336" y="181" width="81.2" height="14" rx="3" fill="var(--fig-petrol-soft)" stroke="var(--fig-petrol)" stroke-width="1.2"/>
  <text x="336" y="206" font-family="Geist Mono, monospace" font-size="8.8" fill="var(--fig-ink-muted)">70% · $0.57/q</text>
  <text x="272" y="229" font-size="9.5" fill="var(--fig-ink-secondary)">RLM</text>
  <rect x="336" y="219" width="116" height="14" rx="3" fill="var(--fig-surface-alt)"/>
  <rect x="336" y="219" width="105.6" height="14" rx="3" fill="var(--fig-teal-soft)" stroke="var(--fig-teal)" stroke-width="1.2"/>
  <text x="336" y="244" font-family="Geist Mono, monospace" font-size="8.8" fill="var(--fig-ink-muted)">91% · $0.99/q</text>
  <rect x="486.0" y="62.0" width="206.0" height="202.0" rx="8.0" fill="var(--fig-surface)" stroke="var(--fig-slate-border)" stroke-width="1.2"/>
  <text x="589.0" y="82.0" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--fig-ink)">OOLONG (131K)</text>
  <text x="498" y="115" font-size="9.5" fill="var(--fig-ink-secondary)">Base GPT-5</text>
  <rect x="562" y="105" width="116" height="14" rx="3" fill="var(--fig-surface-alt)"/>
  <rect x="562" y="105" width="51.0" height="14" rx="3" fill="var(--fig-slate-soft)" stroke="var(--fig-slate)" stroke-width="1.2"/>
  <text x="562" y="130" font-family="Geist Mono, monospace" font-size="8.8" fill="var(--fig-ink-muted)">44% · $0.14/q</text>
  <text x="498" y="153" font-size="9.5" fill="var(--fig-ink-secondary)">CodeAct</text>
  <rect x="562" y="143" width="116" height="14" rx="3" fill="var(--fig-surface-alt)"/>
  <rect x="562" y="143" width="44.1" height="14" rx="3" fill="var(--fig-peach-soft)" stroke="var(--fig-peach)" stroke-width="1.2"/>
  <text x="562" y="168" font-family="Geist Mono, monospace" font-size="8.8" fill="var(--fig-ink-muted)">38% · $0.61/q</text>
  <text x="498" y="191" font-size="9.5" fill="var(--fig-ink-secondary)">Summary</text>
  <rect x="562" y="181" width="116" height="14" rx="3" fill="var(--fig-surface-alt)"/>
  <rect x="562" y="181" width="53.4" height="14" rx="3" fill="var(--fig-petrol-soft)" stroke="var(--fig-petrol)" stroke-width="1.2"/>
  <text x="562" y="206" font-family="Geist Mono, monospace" font-size="8.8" fill="var(--fig-ink-muted)">46% · $0.13/q</text>
  <text x="498" y="229" font-size="9.5" fill="var(--fig-ink-secondary)">RLM</text>
  <rect x="562" y="219" width="116" height="14" rx="3" fill="var(--fig-surface-alt)"/>
  <rect x="562" y="219" width="65.5" height="14" rx="3" fill="var(--fig-teal-soft)" stroke="var(--fig-teal)" stroke-width="1.2"/>
  <text x="562" y="244" font-family="Geist Mono, monospace" font-size="8.8" fill="var(--fig-ink-muted)">56.5% · $0.43/q</text>
</svg>

### Key Takeaways

- **10M+ token scale**: RLMs successfully process inputs 100x beyond context windows
- **Dramatic improvements**: 2x better on long tasks, enables impossible tasks
- **Cost-effective**: Median cost is **cheaper** than base model while performing far better
- **Scales with complexity**: Performance degrades gracefully unlike base models

---

## Emergent Intelligence: What RLMs Learn to Do

Perhaps the most fascinating finding: **RLMs spontaneously develop sophisticated problem-solving strategies** without explicit training. The researchers observed several emergent behaviors:

### 1. Smart Filtering Using Code & Priors

RLMs learn to filter massive datasets without reading everything:

```python
# Example: RLM searching 10M chars for festival information

# Step 1: Use regex + domain knowledge to filter
import re

festival_keywords = ["festival", "La Union", "celebration", "event"]
results = {}

# Only examine chunks containing keywords
for i, chunk in enumerate(context.split("\n")):
    if any(keyword.lower() in chunk.lower() for keyword in festival_keywords):
        results[i] = chunk
        print(f"Found relevant line {i}: {chunk[:100]}...")

# Step 2: Only send filtered content to sub-LLM
relevant_context = "\n".join(results.values())
answer = llm_query(f"About the festival: {relevant_context}")
```

**Why this matters**: The LLM avoided reading 99.9% of irrelevant content, saving massive cost.

### 2. Recursive Chunking for Dense Tasks

For semantically complex tasks, RLMs chunk intelligently:

<svg class="iso-svg" viewBox="0 0 720 194" xmlns="http://www.w3.org/2000/svg" font-family="Geist Sans, system-ui, sans-serif" font-size="12" role="img" aria-labelledby="b18-f5-title">
  <title id="b18-f5-title">RLM semantic classification flow batching 1000 questions</title>
  <defs>
    <marker id="b18-f5-t" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="var(--fig-teal)"/></marker>
  </defs>
  <text x="360" y="26" text-anchor="middle" font-size="14.5" font-weight="600" fill="var(--fig-ink)">Semantic Batching Example: 1,000 Questions</text>
  <text x="360" y="44" text-anchor="middle" font-size="10.5" fill="var(--fig-ink-muted)">RLM partitions long corpora into programmatic batches and aggregates answers</text>
  <rect x="36.0" y="82.0" width="140.0" height="64.0" rx="8.0" fill="var(--fig-surface)" stroke="var(--fig-slate-border)" stroke-width="1.2"/>
  <text x="106.0" y="110.0" text-anchor="middle" font-size="11" font-weight="600" fill="var(--fig-ink)">1,000 Questions</text>
  <text x="106.0" y="128.0" text-anchor="middle" font-size="9.2" font-weight="400" fill="var(--fig-ink-muted)" font-family="Geist Mono, monospace">REPL array context</text>
  <rect x="212.0" y="82.0" width="134.0" height="64.0" rx="8.0" fill="var(--fig-petrol-soft)" stroke="var(--fig-petrol-border)" stroke-width="1.2"/>
  <text x="279.0" y="110.0" text-anchor="middle" font-size="11" font-weight="600" fill="var(--fig-ink)">Batch Splitter</text>
  <text x="279.0" y="128.0" text-anchor="middle" font-size="9.2" font-weight="400" fill="var(--fig-ink-muted)" font-family="Geist Mono, monospace">50 items × 20 calls</text>
  <rect x="382.0" y="82.0" width="134.0" height="64.0" rx="8.0" fill="var(--fig-chartreuse-soft)" stroke="var(--fig-chartreuse-border)" stroke-width="1.2"/>
  <text x="449.0" y="110.0" text-anchor="middle" font-size="11" font-weight="600" fill="var(--fig-ink)">Sub-LLM Map</text>
  <text x="449.0" y="128.0" text-anchor="middle" font-size="9.2" font-weight="400" fill="var(--fig-ink-muted)" font-family="Geist Mono, monospace">parallel classification</text>
  <rect x="552.0" y="82.0" width="132.0" height="64.0" rx="8.0" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="1.2"/>
  <text x="618.0" y="110.0" text-anchor="middle" font-size="11" font-weight="600" fill="var(--fig-ink)">Aggregate</text>
  <text x="618.0" y="128.0" text-anchor="middle" font-size="9.2" font-weight="400" fill="var(--fig-ink-muted)" font-family="Geist Mono, monospace">typed JSON counts</text>
  <line x1="176.0" y1="114.0" x2="210.0" y2="114.0" stroke="var(--fig-teal)" stroke-width="1.6" marker-end="url(#b18-f5-t)"/>
  <line x1="346.0" y1="114.0" x2="380.0" y2="114.0" stroke="var(--fig-teal)" stroke-width="1.6" marker-end="url(#b18-f5-t)"/>
  <line x1="516.0" y1="114.0" x2="550.0" y2="114.0" stroke="var(--fig-teal)" stroke-width="1.6" marker-end="url(#b18-f5-t)"/>
  <text x="360.0" y="174.0" text-anchor="middle" font-size="9.5" font-weight="400" fill="var(--fig-ink-muted)" font-family="Geist Mono, monospace">Zero truncation · deterministic coverage over every item · auditable per-batch logs</text>
</svg>

### 3. Answer Verification Through Sub-Calls

RLMs validate their reasoning:

```python
# Pattern observed in successful RLM runs:

# Step 1: Generate candidate answer
candidate = process_all_chunks(context)

# Step 2: Verify using a fresh sub-call (avoids context rot!)
verification_prompt = f"""
Given this answer: {candidate}

And this evidence: {relevant_excerpts}

Is the answer correct? If not, what should it be?
"""
verified = llm_query(verification_prompt)

# Step 3: Only return if verification passes
if "correct" in verified.lower():
    return candidate
else:
    return extract_corrected_answer(verified)
```

### 4. Variable-Based Assembly for Long Outputs

For tasks requiring long outputs (>10K tokens), RLMs use variables:

```txt
Task: Generate pairs of matching items from 1000 entries
      (Output could be 50K+ tokens!)

RLM Strategy:
  results = []  # Store in Python variable, not token space

  for chunk in chunks:
      pairs = llm_query(f"Find matching pairs in {chunk}")
      results.extend(pairs)  # Accumulate programmatically

  # Output can be arbitrarily long!
  return FINAL_VAR(results)  # Return the variable itself

This bypasses the model's output token limit entirely!
```

### Key Takeaways

- **Zero-shot problem solving**: RLMs develop strategies without task-specific training
- **Model priors + code**: Combining LLM knowledge with programmatic control
- **Self-verification**: Using sub-calls to validate reasoning and avoid errors
- **Unbounded outputs**: Variables enable outputs beyond token limits

---

## When to Use RLMs

### Perfect Use Cases

✅ **Multi-document research**: Synthesizing info from 100+ papers
✅ **Code repository analysis**: Understanding large codebases
✅ **Dense aggregation**: Tasks requiring processing most/all of the input
✅ **Long-horizon reasoning**: Multi-step problems needing deep context

### When to Stick with Base Models

❌ **Short prompts** (<10K tokens): Base models perform slightly better
❌ **Simple retrieval**: Single needle-in-haystack problems
❌ **Speed-critical**: RLMs trade latency for capability
❌ **Fixed budgets**: High variance in cost due to trajectory length

### Cost-Benefit Trade-off

<svg class="iso-svg" viewBox="0 0 720 304" xmlns="http://www.w3.org/2000/svg" font-family="Geist Sans, system-ui, sans-serif" font-size="12" role="img" aria-labelledby="b18-f6-title">
  <title id="b18-f6-title">Performance crossover showing when RLM outperforms direct context prompting</title>
  <text x="360" y="26" text-anchor="middle" font-size="14.5" font-weight="600" fill="var(--fig-ink)">When Does RLM Win? Complexity &amp; Length Crossover</text>
  <text x="360" y="44" text-anchor="middle" font-size="10.5" fill="var(--fig-ink-muted)">RLM avoids quadratic context decay and overtakes direct prompting as input grows</text>
  <line x1="64.0" y1="254.0" x2="670.0" y2="254.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="257.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">0%</text>
  <line x1="64.0" y1="167.9" x2="670.0" y2="167.9" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="171.4" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">50%</text>
  <line x1="64.0" y1="81.8" x2="670.0" y2="81.8" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="85.3" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">100%</text>
  <line x1="64.0" y1="254.0" x2="64.0" y2="258.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="64.0" y="270.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">4K</text>
  <line x1="215.5" y1="254.0" x2="215.5" y2="258.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="215.5" y="270.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">32K</text>
  <line x1="367.0" y1="254.0" x2="367.0" y2="258.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="367.0" y="270.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">128K</text>
  <line x1="518.5" y1="254.0" x2="518.5" y2="258.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="518.5" y="270.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">512K</text>
  <line x1="670.0" y1="254.0" x2="670.0" y2="258.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="670.0" y="270.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">2M+</text>
  <line x1="64.0" y1="68.0" x2="64.0" y2="254.0" stroke="var(--fig-axis)" stroke-width="1.2"/>
  <line x1="64.0" y1="254.0" x2="670.0" y2="254.0" stroke="var(--fig-axis)" stroke-width="1.2"/>
  <text x="367.0" y="286.0" text-anchor="middle" font-size="10.5" font-weight="500" fill="var(--fig-ink-secondary)">Effective context length &amp; reasoning density</text>
  <rect x="270.0" y="68" width="400.0" height="186" fill="var(--fig-teal-soft)" opacity="0.6"/>
  <path d="M64.0,95.6 L76.4,95.6 L88.7,95.6 L101.1,95.6 L113.5,95.6 L125.8,95.6 L138.2,95.6 L150.6,95.6 L162.9,95.8 L175.3,98.4 L187.7,102.0 L200.0,106.1 L212.4,110.7 L224.8,115.4 L237.1,120.4 L249.5,125.4 L261.9,130.5 L274.2,135.6 L286.6,140.6 L299.0,145.6 L311.3,150.6 L323.7,155.4 L336.1,160.2 L348.4,164.8 L360.8,169.3 L373.2,173.7 L385.6,177.9 L397.9,182.0 L410.3,185.9 L422.7,189.7 L435.0,193.3 L447.4,196.8 L459.8,200.1 L472.1,203.3 L484.5,206.3 L496.9,209.2 L509.2,211.9 L521.6,214.5 L534.0,217.0 L546.3,219.3 L558.7,221.6 L571.1,223.7 L583.4,225.6 L595.8,227.5 L608.2,229.3 L620.5,230.9 L632.9,232.5 L645.3,234.0 L657.6,235.4 L670.0,236.7" fill="none" stroke="var(--fig-coral)" stroke-width="2.2" stroke-dasharray="5 3"/>
  <path d="M64.0,102.4 L76.4,102.8 L88.7,103.1 L101.1,103.5 L113.5,103.9 L125.8,104.2 L138.2,104.6 L150.6,104.9 L162.9,105.3 L175.3,105.6 L187.7,106.0 L200.0,106.3 L212.4,106.7 L224.8,107.0 L237.1,107.4 L249.5,107.7 L261.9,108.1 L274.2,108.4 L286.6,108.8 L299.0,109.1 L311.3,109.5 L323.7,109.8 L336.1,110.2 L348.4,110.5 L360.8,110.9 L373.2,111.2 L385.6,111.6 L397.9,111.9 L410.3,112.3 L422.7,112.6 L435.0,113.0 L447.4,113.3 L459.8,113.7 L472.1,114.0 L484.5,114.4 L496.9,114.7 L509.2,115.1 L521.6,115.4 L534.0,115.8 L546.3,116.2 L558.7,116.5 L571.1,116.9 L583.4,117.2 L595.8,117.6 L608.2,117.9 L620.5,118.3 L632.9,118.6 L645.3,119.0 L657.6,119.3 L670.0,119.7" fill="none" stroke="var(--fig-teal)" stroke-width="2.5"/>
  <text x="472.0" y="102.0" text-anchor="middle" font-size="10" font-weight="600" fill="var(--fig-teal)" font-family="Geist Mono, monospace">RLM regime (stable accuracy)</text>
  <text x="275.0" y="232.0" text-anchor="middle" font-size="10" font-weight="600" fill="var(--fig-coral)" font-family="Geist Mono, monospace">Direct LLM (context rot)</text>
</svg>

---

## The Future of RLMs

The MIT research opens exciting directions:

### 1. Training RLM-Native Models

Current models weren't trained for this workflow. Imagine models explicitly trained to:
- Make efficient chunking decisions
- Minimize redundant sub-calls
- Predict when recursion is needed

### 2. Deeper Recursion Trees

The study used only 1 level of recursion (root → sub-LLM). What about:
<svg class="iso-svg" viewBox="0 0 720 248" xmlns="http://www.w3.org/2000/svg" font-family="Geist Sans, system-ui, sans-serif" font-size="12" role="img" aria-labelledby="b18-f7-title">
  <title id="b18-f7-title">Recursive sub-LLM tree hierarchy</title>
  <defs>
    <marker id="b18-f7-a" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="var(--fig-axis)"/></marker>
  </defs>
  <text x="360" y="26" text-anchor="middle" font-size="14.5" font-weight="600" fill="var(--fig-ink)">Recursive Sub-LLM Call Hierarchy</text>
  <text x="360" y="44" text-anchor="middle" font-size="10.5" fill="var(--fig-ink-muted)">Bounded tree decomposition keeps every individual call well inside peak attention</text>
  <rect x="285.0" y="62.0" width="150.0" height="36.0" rx="8.0" fill="var(--fig-teal-soft)" stroke="var(--fig-teal-border)" stroke-width="1.2"/>
  <text x="360.0" y="84.0" text-anchor="middle" font-size="11" font-weight="600" fill="var(--fig-ink)">Root LLM (depth 0)</text>
  <line x1="360.0" y1="98.0" x2="155.0" y2="128.0" stroke="var(--fig-axis)" stroke-width="1.4" marker-end="url(#b18-f7-a)"/>
  <rect x="80.0" y="130.0" width="150.0" height="34.0" rx="7.0" fill="var(--fig-petrol-soft)" stroke="var(--fig-petrol-border)" stroke-width="1.2"/>
  <text x="155.0" y="151.0" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--fig-ink)">Sub-LLM 1</text>
  <line x1="360.0" y1="98.0" x2="360.0" y2="128.0" stroke="var(--fig-axis)" stroke-width="1.4" marker-end="url(#b18-f7-a)"/>
  <rect x="285.0" y="130.0" width="150.0" height="34.0" rx="7.0" fill="var(--fig-petrol-soft)" stroke="var(--fig-petrol-border)" stroke-width="1.2"/>
  <text x="360.0" y="151.0" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--fig-ink)">Sub-LLM 2</text>
  <line x1="360.0" y1="98.0" x2="565.0" y2="128.0" stroke="var(--fig-axis)" stroke-width="1.4" marker-end="url(#b18-f7-a)"/>
  <rect x="490.0" y="130.0" width="150.0" height="34.0" rx="7.0" fill="var(--fig-petrol-soft)" stroke="var(--fig-petrol-border)" stroke-width="1.2"/>
  <text x="565.0" y="151.0" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--fig-ink)">Sub-LLM 3</text>
  <line x1="155.0" y1="164.0" x2="80.0" y2="196.0" stroke="var(--fig-axis)" stroke-width="1.4" marker-end="url(#b18-f7-a)"/>
  <rect x="32.0" y="198.0" width="96.0" height="30.0" rx="6.0" fill="var(--fig-surface)" stroke="var(--fig-slate-border)" stroke-width="1.2"/>
  <text x="80.0" y="217.0" text-anchor="middle" font-size="9.5" font-weight="400" fill="var(--fig-ink-secondary)" font-family="Geist Mono, monospace">Leaf 1.1</text>
  <line x1="155.0" y1="164.0" x2="196.0" y2="196.0" stroke="var(--fig-axis)" stroke-width="1.4" marker-end="url(#b18-f7-a)"/>
  <rect x="148.0" y="198.0" width="96.0" height="30.0" rx="6.0" fill="var(--fig-surface)" stroke="var(--fig-slate-border)" stroke-width="1.2"/>
  <text x="196.0" y="217.0" text-anchor="middle" font-size="9.5" font-weight="400" fill="var(--fig-ink-secondary)" font-family="Geist Mono, monospace">Leaf 1.2</text>
  <line x1="360.0" y1="164.0" x2="306.0" y2="196.0" stroke="var(--fig-axis)" stroke-width="1.4" marker-end="url(#b18-f7-a)"/>
  <rect x="258.0" y="198.0" width="96.0" height="30.0" rx="6.0" fill="var(--fig-surface)" stroke="var(--fig-slate-border)" stroke-width="1.2"/>
  <text x="306.0" y="217.0" text-anchor="middle" font-size="9.5" font-weight="400" fill="var(--fig-ink-secondary)" font-family="Geist Mono, monospace">Leaf 2.1</text>
  <line x1="360.0" y1="164.0" x2="422.0" y2="196.0" stroke="var(--fig-axis)" stroke-width="1.4" marker-end="url(#b18-f7-a)"/>
  <rect x="374.0" y="198.0" width="96.0" height="30.0" rx="6.0" fill="var(--fig-surface)" stroke="var(--fig-slate-border)" stroke-width="1.2"/>
  <text x="422.0" y="217.0" text-anchor="middle" font-size="9.5" font-weight="400" fill="var(--fig-ink-secondary)" font-family="Geist Mono, monospace">Leaf 2.2</text>
</svg>

### 3. Asynchronous Processing

Current implementation is sequential. Parallel sub-calls could:
- Reduce latency by 10x+
- Better utilize compute resources
- Enable real-time applications

### 4. Domain-Specific RLMs

Specialized strategies for:
- **Legal**: Case law analysis across thousands of precedents
- **Medical**: Literature review over entire research corpus
- **Code**: Repository-wide refactoring and bug detection

---

## Key Takeaways: The RLM Revolution

1. **Context limits are not fundamental**: RLMs show we can process arbitrarily long inputs through clever inference strategies

2. **Treating prompts as data unlocks new capabilities**: Moving from "all-in-memory" to "programmatic access" is a paradigm shift

3. **Inference-time compute is powerful**: Like test-time compute for reasoning, RLMs show we can scale capability through smarter inference

4. **Emergence without training**: Even unoptimized models develop sophisticated strategies—imagine what trained RLMs could do!

5. **Cost-effective scaling**: Better performance at lower cost proves this isn't just theoretical

---

## Try It Yourself

Want to experiment with RLM-style processing? Here's a starter template:

```python
import anthropic

client = anthropic.Anthropic(api_key="your-key")


def rlm_process(question: str, long_document: str) -> str:
    """Simple RLM-style processing."""

    # 1. Set up the REPL environment context
    system_prompt = f"""You have access to a document with {len(long_document)} characters.
The document is stored in a variable called 'context'.

You can:
- Write Python code to examine parts of it
- Chunk it strategically
- Make sub-queries on specific sections
- Build up your answer incrementally

Think step-by-step and use code to explore the document before answering."""

    # 2. Let the model iterate with code execution
    response = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=4000,
        system=system_prompt,
        messages=[
            {
                "role": "user",
                "content": f"""Question: {question}

The document is available as the 'context' variable.
Use code to explore it and build your answer.""",
            }
        ],
    )

    return response.content


# Example:
answer = rlm_process("What are the main findings?", your_10mb_document)
```

---

## Further Reading

- 📄 [Original Paper](https://arxiv.org/abs/2512.24601) - Full technical details
- 🔬 [Benchmark Suite](https://github.com/mit-oasys/rlm) - OOLONG, BrowseComp+, etc.
- 💻 [Example Trajectories](https://rlm.csail.mit.edu/examples) - See RLMs in action

---

*This breakdown was created to make cutting-edge AI research accessible. For the complete technical treatment with ablations, prompts, and additional experiments, see the [original paper](https://arxiv.org/abs/2512.24601).*

**Questions or thoughts?** This research has huge implications for how we build AI systems that handle real-world information complexity. What applications would you build with 10M+ token capabilities?
