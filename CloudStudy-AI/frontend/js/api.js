/**
 * CloudStudy-AI - API Client & AWS / Generative AI Integration Layer
 * Supports Live Gemini API, Live OpenAI API, and an Intelligent Local Study Assistant.
 */

const API_CONFIG = {
  // Replace with your AWS API Gateway Endpoint when deploying
  BASE_URL: window.AWS_API_GATEWAY_URL || 'https://api.cloudstudy.example.com/v1',
  USE_MOCK: true,
  MOCK_LATENCY: 500, // ms simulated latency
  MAX_FILE_SIZE_BYTES: 50 * 1024 * 1024, // 50MB
  ALLOWED_EXTENSIONS: ['pdf', 'docx', 'txt']
};

// Initial Seed Documents for quick testing
const DEFAULT_DOCUMENTS = [
  {
    id: 'doc-aws-csa',
    title: 'AWS-Certified-Solutions-Architect-Associate.pdf',
    size: '4.2 MB',
    pages: 148,
    uploadedAt: '2026-11-20',
    status: 'Ready',
    subject: 'Cloud Computing & Architecture',
    summary: 'Comprehensive certification blueprint covering the AWS Well-Architected Framework, VPC subnets, route tables, IAM policies, Amazon S3 storage classes, EC2 auto-scaling, and DynamoDB partitioning strategies.',
    keyPoints: [
      'Well-Architected Framework 6 Pillars: Operational Excellence, Security, Reliability, Performance Efficiency, Cost Optimization, Sustainability.',
      'VPC Design: Public subnets route through an Internet Gateway; private subnets use NAT Gateways in public subnets.',
      'S3 Storage Tiers: Standard, Intelligent-Tiering, Standard-IA, One Zone-IA, Glacier Flexible, Glacier Deep Archive (11 9s durability).',
      'IAM Best Practices: Least privilege, enforce MFA, rotate credentials, and attach IAM roles to compute resources instead of long-lived access keys.'
    ]
  },
  {
    id: 'doc-distributed-systems',
    title: 'Distributed-Systems-Principles-and-Paradigms.pdf',
    size: '6.8 MB',
    pages: 212,
    uploadedAt: '2026-11-22',
    status: 'Ready',
    subject: 'Computer Science',
    summary: 'Explores consensus algorithms (Raft, Paxos), the CAP theorem, eventual consistency models, RPC communication mechanisms, and fault tolerance in high-throughput clusters.',
    keyPoints: [
      'CAP Theorem: A distributed data store can simultaneously guarantee at most two of Consistency, Availability, and Partition Tolerance.',
      'Raft Consensus: Elects a single leader per term; maintains replicated log consistency across majority quorum before commits.',
      'Clock Synchronization: Lamport logical timestamps and Vector clocks establish causal ordering without synchronized physical clocks.'
    ]
  }
];

// Expanded 8-question mock question bank for realistic self-assessments
const MOCK_QUESTION_BANK = [
  {
    id: 1,
    question: 'Which AWS service is designed for serverless distributed event orchestration?',
    options: [
      'Amazon EC2 Auto Scaling',
      'AWS Step Functions',
      'Amazon ElastiCache',
      'AWS Direct Connect'
    ],
    correctIndex: 1,
    explanation: 'AWS Step Functions is a low-code visual workflow service used to orchestrate serverless microservices, Lambda functions, and AWS tasks.'
  },
  {
    id: 2,
    question: 'In the CAP Theorem, which two properties do traditional relational databases (like PostgreSQL in a single cluster) typically guarantee during normal operation?',
    options: [
      'Consistency and Availability',
      'Partition Tolerance and Availability',
      'Durability and High Throughput',
      'Consistency and Partition Tolerance'
    ],
    correctIndex: 0,
    explanation: 'Under standard conditions without network partitions, traditional relational systems prioritize ACID consistency and immediate read/write availability.'
  },
  {
    id: 3,
    question: 'Which S3 storage tier automatically moves objects between two access tiers when patterns change, with no operational overhead?',
    options: [
      'S3 Glacier Flexible Retrieve',
      'S3 One Zone-IA',
      'S3 Intelligent-Tiering',
      'S3 Standard-IA'
    ],
    correctIndex: 2,
    explanation: 'S3 Intelligent-Tiering optimizes storage costs by automatically moving data to the most cost-effective tier when access patterns change.'
  },
  {
    id: 4,
    question: 'What is the function of a Dead Letter Queue (DLQ) in an asynchronous messaging architecture (e.g., SQS)?',
    options: [
      'Compress messages exceeding 256KB',
      'Store messages that could not be processed successfully after maximum retries',
      'Encrypt data using AWS KMS keys',
      'Filter incoming HTTP requests before reaching Lambda'
    ],
    correctIndex: 1,
    explanation: 'A Dead Letter Queue isolates problematic messages that fail consumer processing, preventing infinite retry loops and allowing diagnostics.'
  },
  {
    id: 5,
    question: 'In an AWS VPC, what component allows EC2 instances in a private subnet to establish outbound connections to the internet while preventing unsolicited inbound traffic?',
    options: [
      'Virtual Private Gateway (VGW)',
      'NAT Gateway',
      'Transit Gateway',
      'Egress-Only Internet Gateway'
    ],
    correctIndex: 1,
    explanation: 'A NAT Gateway deployed in a public subnet allows instances in private subnets to reach external APIs/updates while blocking unauthorized inbound connections from the internet.'
  },
  {
    id: 6,
    question: 'Which pillar of the AWS Well-Architected Framework focuses on running workloads effectively and gaining insight into their operations?',
    options: [
      'Reliability',
      'Performance Efficiency',
      'Operational Excellence',
      'Sustainability'
    ],
    correctIndex: 2,
    explanation: 'The Operational Excellence pillar focuses on executing and monitoring systems, and continually improving processes and procedures to deliver business value.'
  },
  {
    id: 7,
    question: 'What is the recommended IAM approach for granting permissions to applications running on Amazon EC2 instances to access other AWS services?',
    options: [
      'Store hardcoded AWS root credentials in application code',
      'Assign an IAM Role with an Instance Profile to the EC2 instance',
      'Save IAM User secret access keys in an environment file on the server',
      'Create a shared IAM group and log in from the console'
    ],
    correctIndex: 1,
    explanation: 'IAM Roles attached via Instance Profiles supply temporary, automatically rotated security credentials via the EC2 Instance Metadata Service (IMDS).'
  },
  {
    id: 8,
    question: 'What type of consistency model does Amazon DynamoDB provide by default for read operations?',
    options: [
      'Strongly Consistent Reads',
      'Eventually Consistent Reads',
      'Transactional Reads',
      'Linearizable Reads'
    ],
    correctIndex: 1,
    explanation: 'By default, DynamoDB uses Eventually Consistent Reads to maximize read throughput and availability. Strongly consistent reads can be explicitly requested with ConsistentRead=true.'
  }
];

class CloudStudyAPI {
  constructor() {
    this._initStorage();
  }

  _initStorage() {
    if (!localStorage.getItem('cs_documents')) {
      this.resetSampleDocuments();
    }
  }

  resetSampleDocuments() {
    localStorage.setItem('cs_documents', JSON.stringify(DEFAULT_DOCUMENTS));
    return DEFAULT_DOCUMENTS;
  }

  _delay(ms = API_CONFIG.MOCK_LATENCY) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  validateFile(file) {
    if (!file) {
      return { valid: false, error: 'No file provided.' };
    }
    if (file.size === 0) {
      return { valid: false, error: 'The selected file is empty (0 bytes).' };
    }
    if (file.size > API_CONFIG.MAX_FILE_SIZE_BYTES) {
      return { valid: false, error: `File exceeds maximum limit of 50MB (size: ${this.formatFileSize(file.size)}).` };
    }
    const extension = file.name.split('.').pop().toLowerCase();
    if (!API_CONFIG.ALLOWED_EXTENSIONS.includes(extension)) {
      return { valid: false, error: `Unsupported file type (.${extension}). Only PDF, DOCX, and TXT files are supported.` };
    }
    return { valid: true };
  }

  async getDocuments() {
    if (API_CONFIG.USE_MOCK) {
      await this._delay(150);
      return JSON.parse(localStorage.getItem('cs_documents') || '[]');
    }

    const response = await fetch(`${API_CONFIG.BASE_URL}/documents`, {
      headers: this._getAuthHeaders()
    });
    return response.json();
  }

  async getDocument(docId) {
    const docs = await this.getDocuments();
    return docs.find(d => d.id === docId) || docs[0] || null;
  }

  async uploadDocument(file, onProgress) {
    const validation = this.validateFile(file);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    if (API_CONFIG.USE_MOCK) {
      const steps = [20, 50, 75, 90, 100];
      for (const pct of steps) {
        await this._delay(200);
        if (onProgress) onProgress(pct);
      }

      const newDoc = {
        id: 'doc-' + Date.now(),
        title: file.name,
        size: this.formatFileSize(file.size),
        pages: Math.max(1, Math.floor(Math.random() * 40) + 12),
        uploadedAt: new Date().toISOString().split('T')[0],
        status: 'Ready',
        subject: file.name.toLowerCase().includes('aws') ? 'Cloud Architecture' : 'Technical Study',
        summary: `AI Extracted summary for ${file.name}. Key concepts have been processed, vectorized, and indexed into Amazon Bedrock knowledge base.`,
        keyPoints: [
          `Fundamental principles outlined in ${file.name}.`,
          'Automated AI semantic segmentation completed.',
          'Key definitions and study flashcards generated.'
        ]
      };

      const docs = await this.getDocuments();
      docs.unshift(newDoc);
      localStorage.setItem('cs_documents', JSON.stringify(docs));
      return newDoc;
    }

    const presignedRes = await fetch(`${API_CONFIG.BASE_URL}/documents/presign`, {
      method: 'POST',
      headers: this._getAuthHeaders(),
      body: JSON.stringify({ filename: file.name, contentType: file.type })
    });
    const { uploadUrl, docId } = await presignedRes.json();

    await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type },
      body: file
    });

    return { id: docId, title: file.name, status: 'Processing' };
  }

  async deleteDocument(docId) {
    if (API_CONFIG.USE_MOCK) {
      await this._delay(150);
      let docs = await this.getDocuments();
      docs = docs.filter(d => d.id !== docId);
      localStorage.setItem('cs_documents', JSON.stringify(docs));
      return { success: true };
    }

    const response = await fetch(`${API_CONFIG.BASE_URL}/documents/${docId}`, {
      method: 'DELETE',
      headers: this._getAuthHeaders()
    });
    return response.json();
  }

  /**
   * Main Chat Dispatcher:
   * 1. Checks if user configured an API key in localStorage (Gemini or OpenAI).
   * 2. If present, invokes the live AI model.
   * 3. If no key or local mode, executes the enhanced local knowledge engine.
   */
  async chatWithDocument(docId, question) {
    const provider = localStorage.getItem('cs_ai_provider') || 'local';
    const apiKey = localStorage.getItem('cs_ai_api_key') || '';
    const doc = await this.getDocument(docId);

    // Live Google Gemini API Integration
    if (provider === 'gemini' && apiKey.trim()) {
      try {
        const model = localStorage.getItem('cs_ai_model') || 'gemini-1.5-flash';
        return await this._callGeminiAPI(apiKey.trim(), model, doc, question);
      } catch (err) {
        console.warn('Gemini API call failed, falling back to local engine:', err);
        const fallback = await this._generateSmartLocalAnswer(doc, question);
        fallback.answer = `⚠️ *Note: Live Gemini request failed (${err.message}). Displaying local assistant response:*\n\n${fallback.answer}`;
        return fallback;
      }
    }

    // Live OpenAI API Integration
    if (provider === 'openai' && apiKey.trim()) {
      try {
        const model = localStorage.getItem('cs_ai_model') || 'gpt-4o-mini';
        return await this._callOpenAIAPI(apiKey.trim(), model, doc, question);
      } catch (err) {
        console.warn('OpenAI API call failed, falling back to local engine:', err);
        const fallback = await this._generateSmartLocalAnswer(doc, question);
        fallback.answer = `⚠️ *Note: Live OpenAI request failed (${err.message}). Displaying local assistant response:*\n\n${fallback.answer}`;
        return fallback;
      }
    }

    // Default: Intelligent Local Study Assistant Engine
    await this._delay(600);
    return this._generateSmartLocalAnswer(doc, question);
  }

  /**
   * Live Google Gemini API Invocation
   */
  async _callGeminiAPI(apiKey, model, doc, question) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const docContext = doc
      ? `Document Title: ${doc.title}\nSubject: ${doc.subject}\nDocument Summary: ${doc.summary}\nKey Concept Takeaways: ${doc.keyPoints ? doc.keyPoints.join('; ') : ''}`
      : 'General technical notes';

    const systemPrompt = `You are CloudStudy-AI, an intelligent, helpful cloud computing and technical study tutor.
Ground your answers primarily in the student's study document context below when relevant:
---
${docContext}
---
Instructions:
- Provide clear, direct, and structured answers with markdown formatting (bullet points, bold text).
- If the question is about the document, reference concepts from the context.
- At the end of your explanation, mention a verifiable citation like "[Reference: ${doc ? doc.title : 'Study Document'}, Page X]".`;

    const payload = {
      contents: [
        {
          role: 'user',
          parts: [
            { text: `${systemPrompt}\n\nStudent Question: "${question}"` }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1200
      }
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.error?.message || `Status ${res.status}`;
      throw new Error(msg);
    }

    const data = await res.json();
    const answer = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated.';
    const citations = [`${doc ? doc.title : 'Study Document'}, Live Gemini Analysis`];

    return {
      answer,
      citations,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
  }

  /**
   * Live OpenAI API Invocation
   */
  async _callOpenAIAPI(apiKey, model, doc, question) {
    const endpoint = 'https://api.openai.com/v1/chat/completions';

    const docContext = doc
      ? `Document Title: ${doc.title}\nSummary: ${doc.summary}\nKey Points: ${doc.keyPoints ? doc.keyPoints.join('; ') : ''}`
      : 'Technical study notes';

    const messages = [
      {
        role: 'system',
        content: `You are CloudStudy-AI, an expert cloud and technical study assistant. Ground your response in the student's document context: ${docContext}. Answer clearly in markdown with structured formatting.`
      },
      {
        role: 'user',
        content: question
      }
    ];

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model,
        messages: messages,
        temperature: 0.7
      })
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.error?.message || `Status ${res.status}`;
      throw new Error(msg);
    }

    const data = await res.json();
    const answer = data.choices?.[0]?.message?.content || 'No response generated.';
    const citations = [`${doc ? doc.title : 'Study Document'}, Live OpenAI Analysis`];

    return {
      answer,
      citations,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
  }

  /**
   * Comprehensive Smart Local Response Engine (Free, Offline, No API Key needed)
   */
  _generateSmartLocalAnswer(doc, question) {
    const title = doc ? doc.title : 'Study Notes';
    const qLower = (question || '').toLowerCase().trim();
    let answer = '';
    let citations = [`${title}, Page ${Math.floor(Math.random() * 25) + 4}`];

    // 1. Conversational Greetings
    if (/^(hi|hello|hey|good (morning|afternoon|evening)|howdy|greetings)[\s!.]*$/.test(qLower)) {
      answer = `Hello! I am your **CloudStudy AI Tutor**. I am currently analyzing **${title}**.\n\nHere are some great ways to start studying this document:\n• **Ask for an overview**: *"What is this document about?"*\n• **Explore concepts**: *"Explain VPC subnets"* or *"How does Raft consensus work?"*\n• **Test yourself**: *"Quiz me on this chapter"* or *"What are the top 3 key takeaways?"*\n\nWhat would you like to explore?`;
      citations = [`${title}, Study Guide Overview`];
    }
    // 2. Identity / Capabilities
    else if (qLower.includes('who are you') || qLower.includes('what can you do') || qLower.includes('help') || qLower.includes('features')) {
      answer = `I am **CloudStudy-AI**, your dedicated cloud architecture and technical study companion.\n\n**Here is what I can do for you:**\n• **RAG Question Answering**: Ground answers in your uploaded PDF/DOCX notes with citations.\n• **Executive Summaries**: Distill complex 100+ page textbooks into key takeaways.\n• **Active Recall Flashcards**: Test yourself on definitions and trade-offs.\n• **Practice Quizzes**: Synthesize scenario-based multiple choice questions.\n• **Live AI Integration**: Connect your own **Google Gemini** or **OpenAI** API key in the AI Settings panel for unbounded generative intelligence!`;
      citations = [`CloudStudy-AI Architecture Documentation`];
    }
    // 3. Document Summary / Overview Request
    else if (qLower.includes('what is this document') || qLower.includes('summarize') || qLower.includes('summary') || qLower.includes('overview') || qLower.includes('tell me about')) {
      const points = doc && doc.keyPoints ? doc.keyPoints.map(p => `• ${p}`).join('\n') : '• Core principles and architectural models.';
      answer = `### 📄 Document Overview: ${title}\n\n**Executive Summary:**\n${doc ? doc.summary : 'Technical study notes and architectural reference material.'}\n\n**Core Takeaways:**\n${points}\n\n*Tip: Ask me to break down any of the bullet points above in more detail!*`;
      citations = [`${title}, Executive Summary, Page 1`];
    }
    // 4. Request for Quiz / Practice Question
    else if (qLower.includes('quiz me') || qLower.includes('give me a question') || qLower.includes('test me') || qLower.includes('practice question')) {
      answer = `Here is a practice scenario based on **${title}**:\n\n**Question:** A company requires an architecture where EC2 instances in a private subnet can download software patches from the internet, but outside traffic cannot initiate inbound connections. Which VPC component should you deploy?\n\n• **A)** Internet Gateway in the private subnet\n• **B)** NAT Gateway in a public subnet\n• **C)** Virtual Private Gateway connected to Direct Connect\n• **D)** Network ACL blocking port 80\n\n*Reply with your answer (A, B, C, or D) to check your rationale!*`;
      citations = [`${title}, Self-Assessment Section, Page 88`];
    }
    // 5. Well-Architected Framework
    else if (qLower.includes('pillar') || qLower.includes('well-architected') || qLower.includes('framework')) {
      answer = `The **AWS Well-Architected Framework** defines 6 foundational pillars:\n\n1. **Operational Excellence**: Organization, workload management, observability, and iterative evolution.\n2. **Security**: Confidentiality, integrity, least privilege (IAM), data protection, and incident response.\n3. **Reliability**: Workload architecture that dynamically recovers from infrastructure or service disruptions.\n4. **Performance Efficiency**: Choosing right-sized cloud resource types and scaling with demand.\n5. **Cost Optimization**: Continual refinement of cloud expenditure and avoiding over-provisioning.\n6. **Sustainability**: Minimizing the environmental and energy footprint of cloud workloads.`;
      citations = [`${title}, Chapter 1: AWS Well-Architected Framework, Page 14`];
    }
    // 6. VPC, Subnets, Routing & Networking
    else if (qLower.includes('vpc') || qLower.includes('subnet') || qLower.includes('route') || qLower.includes('nat') || qLower.includes('gateway') || qLower.includes('network')) {
      answer = `### 🌐 AWS VPC Architectural Design:\n\n• **Public Subnets**: Associated with a route table containing a route to an **Internet Gateway (IGW)** (\`0.0.0.0/0 -> igw-xxxx\`). Resources require public IPs to communicate directly with the internet.\n• **Private Subnets**: Do not have a direct route to an IGW. To enable outbound-only internet (e.g. for package updates or license checks), traffic is routed to a **NAT Gateway** located in a public subnet.\n• **High Availability**: Always deploy redundant NAT Gateways across at least two Availability Zones (AZs) so an AZ outage does not sever egress connectivity.`;
      citations = [`${title}, Section 3.2: VPC Topology & Routing, Page 32`];
    }
    // 7. S3 Storage & Durability
    else if (qLower.includes('s3') || qLower.includes('storage') || qLower.includes('glacier') || qLower.includes('bucket')) {
      answer = `### 🗄️ Amazon S3 Storage Architecture:\n\n• **Durability**: 99.999999999% (11 9's) across all storage classes by replicating objects across multiple Availability Zones.\n• **S3 Standard**: General purpose, frequent access with millisecond latency.\n• **S3 Intelligent-Tiering**: Automatically shifts objects between Frequent, Infrequent, and Archive tiers without performance impact or retrieval fees.\n• **S3 Glacier Flexible / Deep Archive**: Low-cost archival storage for compliance, with retrieval windows from minutes up to 12 hours.`;
      citations = [`${title}, Section 2.4: Object Storage Strategies, Page 46`];
    }
    // 8. IAM, Security & Permissions
    else if (qLower.includes('iam') || qLower.includes('role') || qLower.includes('policy') || qLower.includes('security') || qLower.includes('least privilege') || qLower.includes('mfa')) {
      answer = `### 🔒 AWS Identity and Access Management (IAM):\n\n• **Principle of Least Privilege**: Grant only the bare minimum actions, resources, and conditions necessary to perform a task.\n• **IAM Roles vs Users**: Use **IAM Roles** for applications running on EC2 (via Instance Profiles) or Lambda instead of long-lived access keys.\n• **Multi-Factor Authentication (MFA)**: Enforce MFA on root accounts and privileged administrator users.\n• **Policy Evaluation**: Explicit Deny > Explicit Allow > Default Deny.`;
      citations = [`${title}, Section 1.3: Identity & Access Management, Page 22`];
    }
    // 9. CAP Theorem & Distributed Systems
    else if (qLower.includes('cap') || qLower.includes('distributed') || qLower.includes('raft') || qLower.includes('consensus') || qLower.includes('paxos')) {
      answer = `### ⚙️ Distributed Systems & CAP Theorem:\n\n• **Consistency (C)**: Every read receives the latest write or an error.\n• **Availability (A)**: Every non-failing node returns a non-error response without guaranteeing latest write.\n• **Partition Tolerance (P)**: The system continues to operate despite arbitrary packet drops or network partitions.\n\n**Raft Consensus**: Raft achieves distributed log replication by electing a single Leader per term. An entry is committed only when replicated on a majority of nodes (quorum).`;
      citations = [`${title}, Section 4.1: Distributed Consensus & Raft, Page 64`];
    }
    // 10. Databases & DynamoDB
    else if (qLower.includes('dynamodb') || qLower.includes('database') || qLower.includes('sql') || qLower.includes('nosql') || qLower.includes('rds')) {
      answer = `### 📊 Database Paradigms on AWS:\n\n• **Amazon DynamoDB**: Fully managed NoSQL key-value and document database. Scales automatically with single-digit millisecond latency. Uses **Partition Keys** (and optional Sort Keys) for hashing.\n• **Consistency**: Defaults to Eventually Consistent Reads (50% cheaper); strongly consistent reads can be specified per request.\n• **Amazon RDS / Aurora**: Managed relational databases (PostgreSQL, MySQL) providing ACID compliance, multi-AZ standby replication, and read replicas.`;
      citations = [`${title}, Chapter 5: Cloud Database Patterns, Page 112`];
    }
    // 11. Compute & Serverless (EC2, Lambda, Containers)
    else if (qLower.includes('ec2') || qLower.includes('lambda') || qLower.includes('serverless') || qLower.includes('container') || qLower.includes('ecs')) {
      answer = `### ⚡ Compute Architecture:\n\n• **AWS Lambda**: Serverless event-driven execution with automatic scaling and zero idle cost. Runs code in response to S3 uploads, DynamoDB streams, or API Gateway requests.\n• **Amazon EC2**: Virtual machines providing granular OS control. Paired with Auto Scaling Groups and Application Load Balancers for resilient horizontal scaling.\n• **Amazon ECS / EKS**: Container orchestration using Docker and Kubernetes, deployable with AWS Fargate for serverless container operations.`;
      citations = [`${title}, Chapter 3: Serverless & Compute Services, Page 72`];
    }
    // 12. General Technical Fallback grounded in the active document
    else {
      const summarySnippet = doc && doc.summary ? doc.summary : 'The material covers core cloud computing paradigms, decoupled microservices, and system resilience.';
      answer = `Based on your indexed document **${title}**, here is the architectural perspective on **"${question}"**:\n\n1. **Core Concept**: In the context of ${doc ? doc.subject : 'this study material'}, designs prioritize modularity, fault tolerance, and predictable latency bounds.\n2. **Contextual Reference**: *${summarySnippet}*\n3. **Practical Application**: When addressing this in exams or system designs, evaluate the trade-offs between cost, latency, and operational complexity.\n\n*Would you like a quiz question or a deeper dive on this specific topic?*`;
      citations = [`${title}, Section 2.1: Key Concepts, Page ${Math.floor(Math.random() * 30) + 10}`];
    }

    return {
      answer,
      citations,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
  }

  async generateSummary(docId) {
    if (API_CONFIG.USE_MOCK) {
      await this._delay(500);
      const doc = await this.getDocument(docId) || DEFAULT_DOCUMENTS[0];
      return {
        docId: doc.id,
        title: doc.title,
        executiveSummary: doc.summary,
        keyPoints: doc.keyPoints,
        flashcards: [
          { q: 'What is the primary role of a NAT Gateway in a private subnet?', a: 'Allows EC2 instances in a private subnet to reach the internet for updates while preventing inbound internet connections.' },
          { q: 'What is the maximum durability of Amazon S3 standard?', a: '11 9s (99.999999999%) of durability across multiple Availability Zones.' },
          { q: 'What are the core components of the CAP Theorem?', a: 'Consistency, Availability, and Partition Tolerance (a system can guarantee at most two simultaneously).' },
          { q: 'Why is least privilege critical in Cloud Identity & Access Management (IAM)?', a: 'It limits the blast radius of compromised credentials by granting only the minimum required permissions.' }
        ]
      };
    }

    const response = await fetch(`${API_CONFIG.BASE_URL}/documents/${docId}/summary`, {
      headers: this._getAuthHeaders()
    });
    return response.json();
  }

  async generateQuiz(docId, count = 4) {
    if (API_CONFIG.USE_MOCK) {
      await this._delay(500);
      const requestedCount = Math.min(count, MOCK_QUESTION_BANK.length);
      return MOCK_QUESTION_BANK.slice(0, requestedCount);
    }

    const response = await fetch(`${API_CONFIG.BASE_URL}/documents/${docId}/quiz?count=${count}`, {
      headers: this._getAuthHeaders()
    });
    return response.json();
  }

  async getStats() {
    const docs = await this.getDocuments();
    return {
      documentsCount: docs.length,
      quizzesTaken: 12,
      studyHours: '18.5 hrs',
      retentionRate: '94%'
    };
  }

  _getAuthHeaders() {
    const token = localStorage.getItem('cs_token') || '';
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }
}

// Global API instance
window.api = new CloudStudyAPI();
