import * as pdfjsLib from 'pdfjs-dist'
import mammoth from 'mammoth'
import type { ResumeFields } from '../slices/resumeSlice'

// Required for pdfjs worker when using vite
// @ts-ignore
import pdfWorker from 'pdfjs-dist/build/pdf.worker.mjs?worker&url'
;(pdfjsLib as any).GlobalWorkerOptions.workerSrc = pdfWorker

const emailRegex = /([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/i
const phoneRegex = /(\+?\d[\d\s\-().]{8,}\d)/ // Crude but works
const nameLabelRegex = /name\s*[:\-]\s*([^\n\r]+)/i

export async function parseResume(file: File): Promise<ResumeFields> {
  const extension = file.name.toLowerCase().split('.').pop()
  let textContent = ''
  try {
    if (extension === 'pdf') {
      textContent = await readPdf(file)
    } else if (extension === 'docx') {
      textContent = await readDocx(file)
    } else {
      throw new Error('Unsupported file type. Please upload PDF (preferred) or DOCX.')
    }
  } catch (error: any) {
    throw new Error(error?.message ?? 'Failed to read file')
  }

  const email = textContent.match(emailRegex)?.[1]
  const phone = textContent.match(phoneRegex)?.[1]?.replace(/\s+/g, ' ')
  let name: string | undefined
  const nameLabel = textContent.match(nameLabelRegex)?.[1]
  if (nameLabel) name = sanitize(nameLabel)
  if (!name) {
    const line = textContent
      .split(/\r?\n/)
      .map(line => line.trim())
      .find(line => /^[A-Z][a-zA-Z]+ [A-Z][a-zA-Z\-]+/.test(line))
    if (line) name = line.replace(/[,|].*$/, '')
  }
  return { name, email, phone }
}

function sanitize(input: string) {
  return input.replace(/[^a-zA-Z \-'.]/g, '').trim()
}

async function readPdf(file: File): Promise<string> {
  const buffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
  let fullText = ''
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const pageText = content.items.map((item: any) => item.str).join(' ')
    fullText += pageText + '\n'
  }
  return fullText
}

async function readDocx(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.extractRawText({ arrayBuffer })
  return result.value ?? ''
}
