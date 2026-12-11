# CloudStudy-AI ⚡

> **Serverless AI-Powered Study Companion & Knowledge Assistant**  
> Built with modern web standards and architected for **AWS Cloud (Amazon S3, Amazon Bedrock, AWS Lambda, Amazon API Gateway, and Amazon DynamoDB)**.

---

## 🌟 Overview

**CloudStudy-AI** empowers students and cloud engineers to transform static textbooks, lecture slides, and certification syllabi into interactive learning experiences. By indexing documents using Retrieval-Augmented Generation (RAG) and foundational models (Anthropic Claude 3.5 Sonnet on Amazon Bedrock), CloudStudy-AI provides:

1. **📄 Document Ingestion Pipeline**: Presigned Amazon S3 uploads, automated text extraction, and vector embeddings.
2. **💬 Context-Grounded AI Tutor**: Ask questions and receive detailed explanations with verifiable page citations.
3. **📊 Executive Summaries & Flashcards**: Instant architectural takeaways and active-recall flashcard decks.
4. **🎯 Adaptive Self-Assessment Quizzes**: Bedrock-generated multiple choice questions with explanations and scoring.
5. **🔐 Authentication & Progress Tracking**: Cognito-ready session handling and study metrics dashboard.

---

## 📂 Project Structure

```text
CloudStudy-AI/
│
├── frontend/
│   ├── index.html         # Landing page with feature showcases & CTA
│   ├── login.html         # Authentication (Sign In, Sign Up, & 1-Click Demo)
│   ├── dashboard.html     # User metrics, quick actions, and study documents library
│   ├── upload.html        # Document upload interface with processing pipeline
│   ├── chat.html          # Interactive RAG AI study tutor with page citations
│   ├── summary.html       # Smart summaries, key architectural concepts & flashcards
│   ├── quiz.html          # Interactive self-assessment quiz runner with scoring
│   │
│   ├── css/
│   │   └── style.css      # Modern dark-mode design system & responsive layout
│   │
│   ├── js/
│   │   ├── app.js         # Global utilities, toast notifications & DOM bindings
│   │   ├── auth.js        # Authentication & Cognito/Demo session management
│   │   └── api.js         # API integration layer with AWS & Local Mock fallback
│   │
│   └── assets/
│       └── logo.svg       # Brand vector asset
│
└── README.md              # Project documentation and architecture guide
```

---

## ☁️ AWS Cloud Architecture

```mermaid
flowchart TD
    subgraph Client["Frontend (Static Web Hosting)"]
        Browser["User Browser / Mobile Device"]
        CF["Amazon CloudFront (CDN + SSL)"]
        S3Web["Amazon S3 Static Bucket"]
        Browser --> CF --> S3Web
    end

    subgraph Auth["Identity & Access"]
        Cognito["Amazon Cognito User Pool"]
        Browser -.->|Authenticate| Cognito
    end

    subgraph APILayer["API & Serverless Compute"]
        APIGW["Amazon API Gateway"]
        LambdaIngest["Lambda: Document Processor"]
        LambdaRAG["Lambda: RAG Chat & Quiz"]
        Browser -->|REST API Requests| APIGW
        APIGW --> LambdaIngest
        APIGW --> LambdaRAG
    end

    subgraph StorageData["Storage & Database"]
        S3Docs["Amazon S3 (Document Storage)"]
        Dynamo["Amazon DynamoDB (User Stats & History)"]
        LambdaIngest --> S3Docs
        LambdaRAG --> Dynamo
    end

    subgraph AI["Generative AI & RAG Engine"]
        BedrockKB["Amazon Bedrock Knowledge Base (OpenSearch Serverless)"]
        Claude["Anthropic Claude 3.5 Sonnet on Bedrock"]
        Textract["Amazon Textract (OCR)"]
        LambdaIngest --> Textract
        Textract --> BedrockKB
        LambdaRAG --> BedrockKB
        BedrockKB --> Claude
    end
```

### Architectural Highlights
- **Storage Durability**: Document assets are stored in Amazon S3 (99.999999999% durability) with automated lifecycle policies.
- **RAG & Vector Embeddings**: Amazon Bedrock Knowledge Bases automatically segment, vectorize, and retrieve semantic document chunks.
- **Serverless & Cost-Efficient**: Pure serverless stack with AWS Lambda and Amazon API Gateway — scales to zero when not in use.
- **Enterprise Security**: Role-based access control with AWS IAM and Amazon Cognito JWT validation.

---

## 🚀 Quick Start (Local Development)

The frontend is completely client-ready and includes a built-in mock mode, meaning you can open and run it immediately in any browser without needing to deploy AWS infrastructure first.

### Option 1: Live Server / Node.js
```bash
# Navigate to the frontend directory
cd CloudStudy-AI/frontend

# Serve using any lightweight HTTP server
npx serve .
# or with Python
python -m http.server 8080
```
Open your browser at `http://localhost:8080` (or `http://localhost:3000`).

### Option 2: Direct File Open
You can directly open `CloudStudy-AI/frontend/index.html` in your browser (Chrome, Edge, Firefox, Safari).

---

## 🔧 Connecting to a Live AWS Backend

When you are ready to connect to your live AWS backend:

1. Open `frontend/js/api.js`.
2. Update the `API_CONFIG` object:
   ```javascript
   const API_CONFIG = {
     BASE_URL: 'https://YOUR_API_GATEWAY_ID.execute-api.us-east-1.amazonaws.com/prod',
     USE_MOCK: false, // Set to false to invoke live AWS endpoints
   };
   ```
3. Ensure CORS is enabled on your Amazon API Gateway for your web domain.

---

## 🚢 AWS Deployment Guide (S3 + CloudFront)

### Step 1: Create S3 Bucket for Static Hosting
```bash
aws s3 mb s3://cloudstudy-ai-web-<your-account-id> --region us-east-1
```

### Step 2: Upload Frontend Assets
```bash
cd CloudStudy-AI/frontend
aws s3 sync . s3://cloudstudy-ai-web-<your-account-id>/ --delete
```

### Step 3: Configure CloudFront Distribution
1. Create a CloudFront Distribution pointing to your S3 bucket as the origin.
2. Set default root object to `index.html`.
3. Configure custom error response for 404/403 to point to `/index.html` for single-page routing if needed.
4. Attach an AWS Certificate Manager (ACM) SSL certificate for custom domain mapping.

---

## 📄 License
This project is open-source under the MIT License.
