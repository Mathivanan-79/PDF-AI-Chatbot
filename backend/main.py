from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from services.rag import process_pdf, answer_query
import os
import tempfile
from pydantic import BaseModel

app = FastAPI(title="PDF Chat API")

# Setup CORS for the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For production, restrict this to the frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Welcome to the PDF Chat API!"}

@app.post("/upload")
async def upload_pdf(file: UploadFile = File(...)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    
    # Save uploaded file temporarily
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name
    
    try:
        print(f"\n📂 Uploading and processing file: {file.filename}")
        # Process the PDF (extract text, chunk, embed, save to FAISS)
        await process_pdf(tmp_path)
        print(f"✅ Finished indexing: {file.filename}\n")
        return {"message": "PDF uploaded and processed successfully."}
    except Exception as e:
        print(f"❌ Error during file processing: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        # Clean up temporary file
        os.remove(tmp_path)

class ChatRequest(BaseModel):
    query: str
    history: list = []

@app.post("/chat")
async def chat_with_pdf(request: ChatRequest):
    try:
        print(f"\n💬 User Question: {request.query}")
        response = await answer_query(request.query, request.history)
        print(f"🤖 Bot Answer: {response}\n")
        return {"answer": response}
    except Exception as e:
        print(f"❌ Chat Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
