/**
 * The GenAI Curriculum — exhaustive content matrix.
 *
 * 5 tiers × 6 modules = 30 cards arranged on the cylindrical wall.
 * Each item: { id, title, tier, shortAbstract, deepDiveText }
 */

export const TIERS = [
  {
    index: 1,
    name: 'FOUNDATIONS',
    level: 'BEGINNER',
    accent: '#4fd8ff',
  },
  {
    index: 2,
    name: 'EMBEDDINGS & RETRIEVAL',
    level: 'INTERMEDIATE',
    accent: '#3dffb4',
  },
  {
    index: 3,
    name: 'TRAINING & ALIGNMENT',
    level: 'ADVANCED',
    accent: '#b48bff',
  },
  {
    index: 4,
    name: 'ORCHESTRATION & AGENTS',
    level: 'EXPERT',
    accent: '#ffb347',
  },
  {
    index: 5,
    name: 'MULTIMODALITY',
    level: 'EXPERT',
    accent: '#ff5e8a',
  },
];

export const CURRICULUM = [
  // ─────────────────────────────────────────────────────────────
  // TIER 1: FOUNDATIONS (Beginner)
  // ─────────────────────────────────────────────────────────────
  {
    id: 1,
    title: 'Tokenization & Vocabularies',
    tier: 1,
    shortAbstract:
      'How raw text is fractured into the atomic units a model can actually read.',
    deepDiveText:
      'Tokenization converts an arbitrary string of text into a sequence of integer IDs drawn from a fixed vocabulary, typically built with subword algorithms like Byte-Pair Encoding (BPE) or SentencePiece that merge frequently co-occurring character sequences. Because the vocabulary is finite (commonly 32K–256K entries), rare words are decomposed into multiple subword pieces while common words map to a single token, balancing sequence length against coverage. Every downstream cost — context window limits, API pricing, and even arithmetic or spelling failures — traces directly back to how this discretization step segments the input.',
  },
  {
    id: 2,
    title: 'Word Embeddings',
    tier: 1,
    shortAbstract:
      'Mapping discrete tokens into continuous space where meaning becomes geometry.',
    deepDiveText:
      'An embedding layer is a learned lookup table that maps each token ID to a dense vector of floats (often 768–8192 dimensions), so that semantically related tokens occupy nearby regions of the vector space. During training, gradient descent nudges these vectors so that distributional similarity — words appearing in similar contexts — translates into geometric proximity, which is why analogies like king − man + woman ≈ queen emerge. These vectors are the true input to a neural network: everything the model "knows" about a token at layer zero is encoded in that single point in high-dimensional space.',
  },
  {
    id: 3,
    title: 'The Attention Mechanism',
    tier: 1,
    shortAbstract:
      'The query–key–value routing system that lets every token look at every other token.',
    deepDiveText:
      'Attention projects each token into three vectors — a query, a key, and a value — then scores every query against every key with a scaled dot product, applies a softmax to turn scores into weights, and outputs a weighted sum of the values. This lets each position dynamically pull in information from the most relevant other positions, regardless of distance, replacing the fixed, sequential memory of recurrent networks. Multi-head attention runs many of these routing operations in parallel subspaces, allowing the model to track syntax, coreference, and long-range dependencies simultaneously.',
  },
  {
    id: 4,
    title: 'Transformer Architecture',
    tier: 1,
    shortAbstract:
      'The stacked attention-plus-MLP blueprint behind virtually every modern model.',
    deepDiveText:
      'A Transformer stacks identical blocks, each containing a multi-head self-attention sublayer followed by a position-wise feed-forward network (MLP), with residual connections and layer normalization wrapped around both. Positional information is injected via learned, sinusoidal, or rotary encodings so the otherwise order-blind attention operation can distinguish sequence position. Decoder-only variants apply a causal mask so each token attends only to its predecessors, which is what enables autoregressive next-token generation at scale.',
  },
  {
    id: 5,
    title: 'Large Language Models (LLMs)',
    tier: 1,
    shortAbstract:
      'What happens when transformers, web-scale data, and compute collide.',
    deepDiveText:
      'An LLM is a decoder-only Transformer with billions to trillions of parameters trained on a single deceptively simple objective: predict the next token across trillions of tokens of text. Scaling laws show that loss falls predictably as parameters, data, and compute grow together, and qualitatively new capabilities — in-context learning, chain-of-thought reasoning, instruction following — emerge along that curve. At inference time the model generates one token at a time, feeding each output back as input, with sampling parameters like temperature and top-p shaping the determinism–creativity trade-off.',
  },
  {
    id: 6,
    title: 'Prompt Engineering Basics',
    tier: 1,
    shortAbstract:
      'Steering a frozen model with nothing but the structure of its input.',
    deepDiveText:
      'Prompt engineering exploits the fact that an LLM is a conditional probability machine: everything placed in the context window reshapes the distribution over what comes next. Core techniques include role assignment (system prompts), few-shot examples that demonstrate the desired input→output mapping, explicit output format constraints, and chain-of-thought scaffolds that elicit intermediate reasoning before a final answer. Because no weights change, iteration is instant — making the prompt the cheapest and fastest optimization surface in the entire GenAI stack.',
  },

  // ─────────────────────────────────────────────────────────────
  // TIER 2: EMBEDDINGS & RETRIEVAL (Intermediate)
  // ─────────────────────────────────────────────────────────────
  {
    id: 7,
    title: 'Dense Vector Embeddings',
    tier: 2,
    shortAbstract:
      'Compressing whole sentences and documents into single searchable points.',
    deepDiveText:
      'Embedding models — typically bi-encoder Transformers trained with contrastive objectives — map an entire passage of text to one fixed-length vector such that semantic similarity becomes cosine similarity. Training pulls matched pairs (a question and its answer, a sentence and its paraphrase) together in the space while pushing unrelated pairs apart, often using hard negatives mined from near-misses. The result is a universal interface for meaning: search, clustering, deduplication, recommendation, and classification all reduce to geometry over these vectors.',
  },
  {
    id: 8,
    title: 'Vector Databases',
    tier: 2,
    shortAbstract:
      'Purpose-built storage engines for similarity search over millions of embeddings.',
    deepDiveText:
      'A vector database persists embeddings alongside their source payloads and metadata, exposing a top-k nearest-neighbor query as its primitive operation instead of exact-match lookup. Internally it builds approximate indexes (HNSW graphs, IVF cells, or product-quantized codes) and pairs them with metadata filtering, hybrid keyword+vector scoring, and CRUD semantics so embeddings stay synchronized with changing source data. Engines like Pinecone, Weaviate, Qdrant, Milvus, and pgvector differ chiefly in how they balance recall, latency, memory footprint, and filtered-search performance.',
  },
  {
    id: 9,
    title: 'Approximate Nearest Neighbors (ANN)',
    tier: 2,
    shortAbstract:
      'Trading a sliver of recall for orders-of-magnitude faster similarity search.',
    deepDiveText:
      'Exact nearest-neighbor search is linear in corpus size, so ANN algorithms restructure the space to visit only a tiny fraction of candidates: HNSW builds a multi-layer navigable small-world graph descended greedily from sparse top layers to dense bottom ones, while IVF partitions vectors into Voronoi cells and probes only the closest few. Product quantization compresses vectors into compact codes so billions of them fit in RAM, at the cost of approximate distances. Tuning parameters like efSearch or nprobe sets an explicit dial between recall (did we find the true neighbors?) and queries-per-second.',
  },
  {
    id: 10,
    title: 'Retrieval-Augmented Generation (RAG)',
    tier: 2,
    shortAbstract:
      'Bolting a search engine onto an LLM so it can cite what it never memorized.',
    deepDiveText:
      'RAG splits knowledge from reasoning: at query time, the user question is embedded, the top-k most relevant chunks are retrieved from a vector index, and those chunks are injected into the prompt as grounding context before the LLM generates an answer. This keeps responses current without retraining, dramatically reduces hallucination by anchoring claims to retrieved evidence, and enables citations back to source documents. The pipeline quality is gated by its weakest stage — chunking, embedding, retrieval, and prompt assembly each compound into the final answer.',
  },
  {
    id: 11,
    title: 'Advanced RAG Patterns',
    tier: 2,
    shortAbstract:
      'Reranking, query rewriting, and hybrid search — fixing naive RAG where it breaks.',
    deepDiveText:
      'Production RAG layers corrective machinery around the naive retrieve-then-generate loop: queries are rewritten or decomposed (HyDE generates a hypothetical answer to embed; multi-query fans out paraphrases), retrieval fuses dense vectors with sparse BM25 keyword scores, and a cross-encoder reranker rescores the candidate set with full query–document attention before the context is assembled. Agentic variants like Self-RAG and corrective RAG let the model judge retrieval quality and trigger another search round when evidence is weak. Each stage targets a distinct failure mode — vocabulary mismatch, lost-in-the-middle, and shallow first-pass relevance.',
  },
  {
    id: 12,
    title: 'Semantic Chunking Strategies',
    tier: 2,
    shortAbstract:
      'Where you cut a document decides what your retriever can ever find.',
    deepDiveText:
      'Chunking segments source documents into retrieval units, and the cut points determine whether a fact survives intact or is severed from its context — fixed-size token windows with overlap are the robust baseline, while recursive splitting respects paragraph and section boundaries. Semantic chunking goes further by embedding consecutive sentences and placing breaks where cosine similarity drops, so each chunk holds one coherent topic. Advanced schemes decouple matching from reading: retrieve against small precise chunks or document summaries, then hand the LLM the expanded parent context (small-to-big / parent-document retrieval).',
  },

  // ─────────────────────────────────────────────────────────────
  // TIER 3: TRAINING & ALIGNMENT (Advanced)
  // ─────────────────────────────────────────────────────────────
  {
    id: 13,
    title: 'LLM Pre-training',
    tier: 3,
    shortAbstract:
      'Trillions of tokens, thousands of GPUs, one objective: predict the next token.',
    deepDiveText:
      'Pre-training optimizes cross-entropy loss on next-token prediction over massive deduplicated and filtered corpora, distributed across GPU clusters with a combination of data, tensor, and pipeline parallelism (plus ZeRO-style optimizer sharding to fit the states in memory). Compute-optimal scaling (Chinchilla) prescribes roughly 20 tokens per parameter, though modern models heavily over-train smaller architectures because inference cost dominates deployment economics. The output is a base model — a raw distribution over text that completes documents fluently but follows no instructions and respects no boundaries.',
  },
  {
    id: 14,
    title: 'Instruction Fine-Tuning (IFT)',
    tier: 3,
    shortAbstract:
      'Teaching a raw text-completer to behave like an assistant.',
    deepDiveText:
      'Instruction fine-tuning continues training the base model on curated (instruction, response) pairs formatted with a chat template, with loss typically computed only on the response tokens so the model learns to answer rather than to imitate prompts. A few tens of thousands of high-quality, diverse examples suffice to convert document completion into instruction following — quality and diversity dominate raw quantity (the LIMA finding). This stage defines the assistant’s surface behavior: format discipline, refusal style, multi-turn coherence, and the dialogue persona users actually interact with.',
  },
  {
    id: 15,
    title: 'PEFT & LoRA',
    tier: 3,
    shortAbstract:
      'Fine-tuning billions of parameters by training only millions of them.',
    deepDiveText:
      'Parameter-Efficient Fine-Tuning freezes the pre-trained weights and trains a small set of injected parameters; LoRA, the dominant method, adds a low-rank decomposition ΔW = B·A (rank 4–64) alongside each frozen weight matrix, cutting trainable parameters by 99%+ while matching full fine-tuning quality on most tasks. QLoRA pushes further by quantizing the frozen base to 4-bit NF4 and backpropagating through it into the LoRA adapters, putting 70B-parameter fine-tunes within reach of a single GPU. Because adapters are megabytes rather than gigabytes, one base model can serve many tasks by hot-swapping or merging adapters at deployment time.',
  },
  {
    id: 16,
    title: 'Quantization (GGML/GGUF/AWQ)',
    tier: 3,
    shortAbstract:
      'Shrinking weights from 16 bits to 4 so frontier models fit on consumer hardware.',
    deepDiveText:
      'Quantization re-encodes model weights from 16-bit floats into low-bit integers (8, 4, even 2 bits) by storing per-group scale factors that map the integer grid back to the original value range, slashing memory footprint and memory-bandwidth-bound inference latency. Methods differ in how they protect accuracy: GPTQ minimizes layer-wise reconstruction error using second-order information, AWQ keeps the ~1% of weight channels with the largest activation magnitudes in higher precision, and GGUF (the llama.cpp format) packs block-quantized weights with k-quant schemes for CPU/GPU-hybrid execution. The practical result: a 70B model that needs 140GB at FP16 runs in ~40GB at 4-bit with only marginal benchmark degradation.',
  },
  {
    id: 17,
    title: 'RLHF & Reward Modeling',
    tier: 3,
    shortAbstract:
      'Turning human preference rankings into a gradient signal for behavior.',
    deepDiveText:
      'RLHF first trains a reward model on human comparisons — annotators rank pairs of responses, and a Bradley–Terry objective teaches the model to assign higher scalar scores to preferred outputs. The policy LLM is then optimized with PPO to maximize that learned reward, with a KL-divergence penalty tethering it to the original model so it cannot drift into degenerate high-reward gibberish. This pipeline produced the leap from GPT-3 to ChatGPT-class behavior, but it is operationally heavy (four models in memory) and vulnerable to reward hacking, where the policy exploits flaws in the reward model rather than genuinely improving.',
  },
  {
    id: 18,
    title: 'DPO (Direct Preference Optimization)',
    tier: 3,
    shortAbstract:
      'RLHF’s result without the reinforcement learning machinery.',
    deepDiveText:
      'DPO derives a closed-form equivalence showing that the RLHF objective can be optimized directly as a classification loss on preference pairs — increasing the log-probability margin of chosen over rejected responses, weighted against a frozen reference model. This eliminates the separate reward model, the PPO loop, and online sampling entirely, reducing alignment to a stable supervised-style training run on static preference data. Variants like IPO, KTO (which needs only binary good/bad labels rather than pairs), and ORPO refine the loss to resist overfitting, making preference tuning accessible far beyond frontier labs.',
  },

  // ─────────────────────────────────────────────────────────────
  // TIER 4: ORCHESTRATION & AGENTS (Expert)
  // ─────────────────────────────────────────────────────────────
  {
    id: 19,
    title: 'AI Agents & Autonomous Loops',
    tier: 4,
    shortAbstract:
      'Wrapping an LLM in a perceive–reason–act cycle that pursues goals over many steps.',
    deepDiveText:
      'An agent embeds the LLM in a loop: observe the current state, reason about the next step (the ReAct pattern interleaves explicit thought traces with actions), execute a tool call, then feed the result back as a new observation until a termination condition is met. The model becomes a policy over actions rather than a one-shot text generator, which unlocks multi-step tasks — research, coding, browsing — but compounds per-step error rates across the trajectory. Production agents therefore bolt on planning decomposition, reflection/self-critique passes, persistent memory, and hard budget limits on steps and spend to keep the loop convergent.',
  },
  {
    id: 20,
    title: 'Function Calling & Tool Use',
    tier: 4,
    shortAbstract:
      'The structured contract that lets a language model operate real software.',
    deepDiveText:
      'Tool use exposes external capabilities to the model as JSON-schema function signatures injected into the context; when the model decides a tool is needed, it emits a structured call with typed arguments instead of prose, the runtime executes the function, and the result is appended to the conversation for the model to incorporate. Models are explicitly fine-tuned on this emit-call/read-result format, and constrained decoding can guarantee schema-valid output at the token level. This is the foundational primitive beneath every agent framework — and the reason protocol standards like MCP (Model Context Protocol) matter, since they make tool definitions portable across models and runtimes.',
  },
  {
    id: 21,
    title: 'Multi-Agent Frameworks',
    tier: 4,
    shortAbstract:
      'Decomposing one hard problem across many specialized model instances.',
    deepDiveText:
      'Multi-agent systems assign distinct roles — planner, researcher, coder, critic — to separate LLM instances with their own prompts, tools, and context, coordinated through an orchestrator, a shared message bus, or a graph of handoffs (the architectures behind frameworks like LangGraph, AutoGen, and CrewAI). Specialization keeps each context window small and focused, enables parallel execution, and lets a critic agent catch errors a single self-evaluating model would miss. The engineering cost is coordination: state synchronization, token-budget multiplication, and emergent failure loops between agents make observability and explicit termination conditions non-negotiable.',
  },
  {
    id: 22,
    title: 'Context Window Management',
    tier: 4,
    shortAbstract:
      'Treating the context window as a scarce, costed resource under active management.',
    deepDiveText:
      'Every token in context consumes quadratic attention compute, linear KV-cache memory, and per-token cost, while models empirically attend best to the start and end of long contexts (the lost-in-the-middle effect) — so context engineering is budget allocation, not just truncation. Core techniques include sliding-window and summarization-based conversation compression, retrieval that swaps the full corpus for just-in-time relevant chunks, and prompt caching that reuses the KV-cache of stable prefixes across calls at a fraction of the price. Agent runtimes add hierarchical memory — working context, episodic summaries, and external vector stores — promoting and evicting information the way an OS pages memory.',
  },
  {
    id: 23,
    title: 'Mixture of Experts (MoE)',
    tier: 4,
    shortAbstract:
      'Trillion-parameter capacity with the per-token cost of a much smaller model.',
    deepDiveText:
      'MoE replaces each dense feed-forward sublayer with a bank of parallel expert MLPs plus a learned router that sends every token to only its top-k (typically 1–2) experts, so total parameters grow enormously while per-token FLOPs stay nearly constant. Training balances a load-distribution auxiliary loss so the router does not collapse onto a few favored experts, and inference requires all expert weights resident in memory even though each token activates a small fraction. The architecture powers Mixtral, DeepSeek-V3, and (per credible reporting) GPT-4 — buying a superior capability-per-FLOP curve at the price of memory footprint and distributed-routing complexity.',
  },
  {
    id: 24,
    title: 'Guardrails & Alignment Filters',
    tier: 4,
    shortAbstract:
      'The defense-in-depth layer between a capable model and a production user base.',
    deepDiveText:
      'Production guardrails wrap the model with independent input and output checkpoints: input filters catch prompt injection, jailbreak patterns, and out-of-scope requests before inference, while output filters validate schema conformance, scan for PII and toxicity, and check claims against retrieved sources to suppress hallucinations. Implementations range from regex and classifier cascades to dedicated moderation models (Llama Guard, Constitutional-AI-style critique passes) and rule engines like NeMo Guardrails, all kept architecturally separate from the model they police. The governing principle is defense in depth — alignment training shapes the model’s dispositions, but runtime guardrails assume any single layer can and will be bypassed.',
  },

  // ─────────────────────────────────────────────────────────────
  // TIER 5: MULTIMODALITY (Expert)
  // ─────────────────────────────────────────────────────────────
  {
    id: 25,
    title: 'Vision-Language Models (VLMs)',
    tier: 5,
    shortAbstract:
      'Giving language models eyes by projecting pixels into token space.',
    deepDiveText:
      'A VLM couples a vision encoder (typically a CLIP-style or SigLIP ViT that splits images into patch embeddings) with an LLM through a projection module — a simple MLP in LLaVA, a cross-attention resampler like Q-Former in BLIP-2 — that maps visual features into the language model’s embedding space as soft "image tokens." Training proceeds in stages: align the projector on image–caption pairs while both towers stay frozen, then instruction-tune on visual question-answering and grounding data to unlock dialogue about images. The same recipe extends to video (sampled frames), documents (high-resolution tiling for OCR-free reading), and GUI screenshots — the substrate for computer-using agents.',
  },
  {
    id: 26,
    title: 'Diffusion Models & Latent Spaces',
    tier: 5,
    shortAbstract:
      'Generating images by learning to reverse the destruction of signal into noise.',
    deepDiveText:
      'Diffusion models define a forward process that gradually corrupts data into Gaussian noise over many steps, then train a U-Net or Transformer to predict and remove that noise step-by-step in reverse — sampling starts from pure noise and iteratively denoises it into an image. Latent diffusion (Stable Diffusion) runs this process not on pixels but in the compressed latent space of a pre-trained VAE, cutting compute by an order of magnitude, while text conditioning enters through cross-attention over prompt embeddings and classifier-free guidance amplifies prompt adherence at sampling time. The framework generalizes to any continuous signal — audio, video, even robot trajectories — making denoising the dominant generative paradigm outside of text.',
  },
  {
    id: 27,
    title: 'Flow Matching & DiT',
    tier: 5,
    shortAbstract:
      'Straighter paths from noise to data, modeled by pure Transformers.',
    deepDiveText:
      'Flow matching reframes generation as learning a velocity field that transports noise samples to data samples along continuous trajectories; the rectified-flow variant trains on straight-line interpolations between noise and data, so far fewer integration steps are needed at sampling time than classic curved diffusion paths. Diffusion Transformers (DiT) replace the U-Net denoiser with a Transformer over latent patches, conditioned via adaptive layer norm — restoring the clean scaling laws of language models to image generation. The combination of rectified flow plus DiT backbones is the architecture behind Stable Diffusion 3, Flux, and Sora-class video models, marking the convergence of generative vision onto Transformer scaling.',
  },
  {
    id: 28,
    title: 'Audio & Speech Synthesis',
    tier: 5,
    shortAbstract:
      'Language-model machinery applied to the waveform: TTS, voice cloning, music.',
    deepDiveText:
      'Modern speech synthesis discretizes audio with neural codecs (EnCodec, SoundStream) that compress waveforms into hierarchical token streams, then models those tokens with the same autoregressive Transformer machinery used for text — VALL-E-style systems clone a voice from seconds of reference audio by treating it as a prompt. Diffusion and flow-matching decoders provide an alternative path, generating mel-spectrograms or codec latents non-autoregressively for faster, more stable synthesis. The same token-stream framing powers music generation and real-time speech-to-speech models, where one Transformer ingests and emits interleaved audio and text tokens with sub-second latency.',
  },
  {
    id: 29,
    title: 'Code Generation & Reasoning',
    tier: 5,
    shortAbstract:
      'Why source code became the proving ground for machine reasoning.',
    deepDiveText:
      'Code models exploit a property no other domain offers: outputs are mechanically verifiable, so generated programs can be compiled, executed, and tested, turning correctness into a training signal via execution-feedback reinforcement learning. Modern reasoning models extend this with long chain-of-thought generation — exploring, backtracking, and self-correcting in an extended scratchpad before answering — trained with RL against verifiable rewards (the recipe behind o1/R1-class systems), with test-time compute emerging as a new scaling axis. Agentic coding systems compound these abilities across whole repositories: navigating codebases, editing multiple files, running test suites, and iterating until green.',
  },
  {
    id: 30,
    title: 'Small Language Models (SLMs)',
    tier: 5,
    shortAbstract:
      'The counter-movement: distilled, over-trained models that run on a phone.',
    deepDiveText:
      'SLMs (roughly 0.5B–14B parameters, e.g. Phi, Gemma, Qwen-mini classes) achieve outsized capability by inverting the scaling recipe: train far past compute-optimal token counts on aggressively filtered and synthetic "textbook-quality" data, then distill knowledge from frontier teachers via their outputs or logits. Combined with 4-bit quantization and fast runtimes (llama.cpp, MLX, on-device NPUs), they deliver private, offline, low-latency inference on laptops and phones. Architecturally they anchor cascade and routing systems — a cheap local model handles the easy majority of traffic and escalates only hard queries to a frontier model, optimizing the cost–quality frontier of an entire product.',
  },
];

/** Convenience lookup: tier index → tier metadata. */
export const TIER_BY_INDEX = Object.fromEntries(TIERS.map((t) => [t.index, t]));
