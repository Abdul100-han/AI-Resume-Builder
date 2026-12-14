import { Button } from '@/components/ui/button';
import { ResumeInfoContext } from '@/context/ResumeInfoContext';
import { Brain, LoaderCircle } from 'lucide-react';
import React, { useContext, useState } from 'react'
import { BtnBold, BtnBulletList, BtnClearFormatting, BtnItalic, BtnLink, BtnNumberedList, BtnStrikeThrough, BtnStyles, BtnUnderline, Editor, EditorProvider, HtmlButton, Separator, Toolbar } from 'react-simple-wysiwyg'
import BackendApi from './../../../../service/BackendApi';
import { toast } from 'sonner';
import { useParams } from 'react-router-dom';

function RichTextEditor({onRichTextEditorChange,index,defaultValue}) {
    const [value,setValue]=useState(defaultValue);
    const {resumeInfo}=useContext(ResumeInfoContext)
    const [loading,setLoading]=useState(false);
    const {resumeId}=useParams();

    // Bullets are written on the server from this role and the rest of the CV.
    const GenerateSummeryFromAI=async()=>{
      if(!String(resumeInfo?.experience?.[index]?.title || '').trim())
      {
        toast('Please Add Position Title');
        return ;
      }
      setLoading(true)
      try {
        const { data } = await BackendApi.aiExperienceBullets(resumeId, index, resumeInfo)
        setValue(data.html)
        onRichTextEditorChange({ target: { value: data.html } })
        toast.success('Bullet points written. Edit them as needed, then click Save.')
      } catch (error) {
        toast.error(error.response?.data?.message || 'Could not reach the server to generate bullet points. Try again.')
      } finally {
        setLoading(false)
      }
    }
  
  return (
    <div>
      <div className='flex justify-between my-2'>
        <label className='text-xs'>Summery</label>
        <Button variant="outline" size="sm" 
        onClick={GenerateSummeryFromAI}
        disabled={loading}
        className="flex gap-2 border-primary text-primary">
          {loading?
          <LoaderCircle className='animate-spin'/>:  
          <>
           <Brain className='h-4 w-4'/> Generate from AI 
           </>
        }
         </Button>
      </div>
    <EditorProvider>
      <Editor value={value} onChange={(e)=>{
        setValue(e.target.value);
        onRichTextEditorChange(e)
      }}>
         <Toolbar>
          <BtnBold />
          <BtnItalic />
          <BtnUnderline />
          <BtnStrikeThrough />
          <Separator />
          <BtnNumberedList />
          <BtnBulletList />
          <Separator />
          <BtnLink />
         
         
        </Toolbar>
      </Editor>
      </EditorProvider>
    </div>
  )
}

export default RichTextEditor