import os
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_google_genai import GoogleGenerativeAIEmbeddings, ChatGoogleGenerativeAI
from langchain_community.vectorstores import FAISS
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage
from dotenv import load_dotenv

load_dotenv()

FAISS_INDEX_PATH = "faiss_index"

async def process_pdf(file_path: str):
    """
    Loads a PDF, extracts text, chunks it, and saves to a local FAISS index.
    """
    # 1. Load PDF
    loader = PyPDFLoader(file_path)
    documents = loader.load()

    # 2. Split text into chunks
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        length_function=len
    )
    chunks = text_splitter.split_documents(documents)

    # 3. Create embeddings and store in FAISS using Google Gemini
    embeddings = GoogleGenerativeAIEmbeddings(model="models/gemini-embedding-2")
    
    # Process one by one to avoid Google GenAI batching bug
    vectorstore = FAISS.from_documents([chunks[0]], embeddings)
    if len(chunks) > 1:
        for chunk in chunks[1:]:
            vectorstore.add_documents([chunk])

    # Save locally so we can load it during chat
    vectorstore.save_local(FAISS_INDEX_PATH)

async def answer_query(query: str, chat_history: list = []):
    """
    Loads the FAISS index and answers the query based on the context.
    """
    if not os.path.exists(FAISS_INDEX_PATH):
        raise ValueError("No document has been uploaded yet.")

    embeddings = GoogleGenerativeAIEmbeddings(model="models/gemini-embedding-2")
    vectorstore = FAISS.load_local(FAISS_INDEX_PATH, embeddings, allow_dangerous_deserialization=True)

    # Retrieve relevant documents
    docs = vectorstore.similarity_search(query, k=4)
    context = "\n\n".join([doc.page_content for doc in docs])

    # Setup LLM using Gemini 1.5 Flash
    llm = ChatGoogleGenerativeAI(model="gemini-3.5-flash", temperature=0.3)
    
    # Build message history manually for robustness
    messages = [
        SystemMessage(content=f"You are a helpful assistant. Use the following document context to answer the user's question.\n\nContext:\n{context}")
    ]
    
    for msg in chat_history:
        if "user" in msg and "ai" in msg:
            messages.append(HumanMessage(content=msg["user"]))
            messages.append(AIMessage(content=msg["ai"]))
            
    messages.append(HumanMessage(content=query))

    response = llm.invoke(messages)
    content = response.content
    if isinstance(content, list):
        text_parts = []
        for part in content:
            if isinstance(part, dict) and "text" in part:
                text_parts.append(part["text"])
            elif isinstance(part, str):
                text_parts.append(part)
        return "\n".join(text_parts)
    return str(content) if content is not None else ""
