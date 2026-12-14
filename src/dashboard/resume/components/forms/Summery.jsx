/* eslint-disable react/prop-types */
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ResumeInfoContext } from '@/context/ResumeInfoContext'
import { useContext, useState } from 'react'
import { useParams } from 'react-router-dom'
import BackendApi from './../../../../../service/BackendApi'
import { Brain, LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'

function Summery({ enabledNext }) {
    const { resumeInfo, setResumeInfo } = useContext(ResumeInfoContext)
    const [summery, setSummery] = useState(() => resumeInfo?.summery ?? '')
    const [saving, setSaving] = useState(false)
    const [generating, setGenerating] = useState(false)
    const params = useParams()

    // Every change, including clearing the box, goes straight to the live preview.
    const updateSummary = (value) => {
        setSummery(value)
        setResumeInfo((current) => ({ ...current, summery: value }))
    }

    const generateFromAI = async () => {
        setGenerating(true)
        const previous = summery
        try {
            const { data } = await BackendApi.aiSummary(params?.resumeId, { ...resumeInfo, summery })
            updateSummary(data.summary)
            toast.success('Summary written from your CV. Review it, then click Save.', previous.trim() ? {
                action: { label: 'Undo', onClick: () => updateSummary(previous) },
            } : undefined)
        } catch (error) {
            toast.error(error.response?.data?.message || 'Could not reach the server to generate a summary. Try again.')
        } finally {
            setGenerating(false)
        }
    }

    const onSave = (e) => {
        e.preventDefault()
        setSaving(true)
        BackendApi.updateResume(params?.resumeId, { summery }).then(() => {
            enabledNext(true)
            setSaving(false)
            toast('Details updated')
        }, (error) => {
            setSaving(false)
            toast(error?.response?.data?.message || 'Server Error, Please try again!')
        })
    }

    return (
        <div>
            <div className='p-5 shadow-lg rounded-lg border-t-primary border-t-4 mt-10'>
                <h2 className='font-bold text-lg'>Professional Summary</h2>
                <p>Write a short professional summary for the role you want, or let AI draft one from the rest of your CV.</p>

                <form className='mt-7' onSubmit={onSave}>
                    <div className='flex justify-between items-end gap-3'>
                        <label htmlFor='summary'>Add Summary</label>
                        <Button
                            variant='outline'
                            onClick={generateFromAI}
                            type='button'
                            size='sm'
                            disabled={generating}
                            className='border-primary text-primary flex gap-2'
                        >
                            {generating
                                ? <><LoaderCircle className='h-4 w-4 animate-spin' /> Writing…</>
                                : <><Brain className='h-4 w-4' /> {summery.trim() ? 'Regenerate with AI' : 'Generate from AI'}</>}
                        </Button>
                    </div>
                    <p className='mt-1 text-xs text-gray-500'>
                        AI uses your job title, profile, skills, education, experience, projects and certifications. It replaces the text below; you can edit it before saving.
                    </p>
                    <Textarea
                        id='summary'
                        className='mt-3 min-h-[140px]'
                        required
                        value={summery}
                        disabled={generating}
                        onChange={(e) => updateSummary(e.target.value)}
                    />
                    <div className='mt-2 flex justify-end'>
                        <Button type='submit' disabled={saving || generating}>
                            {saving ? <LoaderCircle className='animate-spin' /> : 'Save'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default Summery
