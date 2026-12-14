import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ResumeInfoContext } from '@/context/ResumeInfoContext'
import { LoaderCircle, X } from 'lucide-react'
import { useContext, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import BackendApi from './../../../../../service/BackendApi'
import { filledHobbies } from '@/lib/resume'
import { toast } from 'sonner'

const MAX_HOBBIES = 15

function Hobbies() {
  const { resumeInfo, setResumeInfo } = useContext(ResumeInfoContext)
  const params = useParams()
  const [loading, setLoading] = useState(false)
  const [list, setList] = useState(() => {
    const existing = filledHobbies(resumeInfo?.hobbies)
    return existing.length > 0 ? existing : [{ name: '' }]
  })

  const setName = (index, name) => {
    const next = list.slice()
    next[index] = { name }
    setList(next)
  }
  const remove = (index) => setList((current) => (current.length > 1 ? current.filter((_, i) => i !== index) : [{ name: '' }]))

  useEffect(() => {
    setResumeInfo((current) => ({ ...current, hobbies: list }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list])

  const onSave = () => {
    setLoading(true)
    BackendApi.updateResume(params.resumeId, { hobbies: list }).then(() => {
      setLoading(false)
      toast('Details updated !')
    }, (error) => {
      setLoading(false)
      toast(error?.response?.data?.message || 'Server Error, Please try again!')
    })
  }

  return (
    <div className='p-5 shadow-lg rounded-lg border-t-primary border-t-4 mt-10'>
      <h2 className='font-bold text-lg'>Hobbies &amp; Interests</h2>
      <p>A few interests that say something about you (e.g. chess, volunteering, building gadgets). Skip this step if you prefer.</p>
      <div className='my-5 space-y-2'>
        {list.map((item, index) => (
          <div key={index} className='flex gap-2'>
            <Input
              aria-label={`Hobby ${index + 1}`}
              placeholder='e.g. Community volunteering'
              maxLength={60}
              value={item.name}
              onChange={(e) => setName(index, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && item.name.trim() && list.length < MAX_HOBBIES) {
                  e.preventDefault()
                  setList([...list, { name: '' }])
                }
              }}
            />
            <Button variant='ghost' size='icon' aria-label={`Remove hobby ${index + 1}`} onClick={() => remove(index)}>
              <X className='h-4 w-4' />
            </Button>
          </div>
        ))}
      </div>
      <div className='flex justify-between'>
        <Button variant='outline' disabled={list.length >= MAX_HOBBIES} onClick={() => setList([...list, { name: '' }])} className='text-primary'>+ Add Hobby</Button>
        <Button disabled={loading} onClick={onSave}>
          {loading ? <LoaderCircle className='animate-spin' /> : 'Save'}
        </Button>
      </div>
    </div>
  )
}

export default Hobbies
