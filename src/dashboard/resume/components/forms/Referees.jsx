import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ResumeInfoContext } from '@/context/ResumeInfoContext'
import { LoaderCircle } from 'lucide-react'
import { useContext, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import BackendApi from './../../../../../service/BackendApi'
import { filledReferees, refereesOnRequest } from '@/lib/resume'
import { toast } from 'sonner'

const blank = () => ({ name: '', position: '', organization: '', phone: '', email: '' })
const ON_REQUEST = [{ availableOnRequest: true }]

function Referees() {
  const { resumeInfo, setResumeInfo } = useContext(ResumeInfoContext)
  const params = useParams()
  const [loading, setLoading] = useState(false)
  const [onRequest, setOnRequest] = useState(() => refereesOnRequest(resumeInfo?.referees))
  // Kept while "on request" is ticked, so unticking brings the entries back.
  const [list, setList] = useState(() => {
    const existing = filledReferees(resumeInfo?.referees)
    return existing.length > 0 ? existing.map((item) => ({ ...blank(), ...item })) : [blank()]
  })

  const handleChange = (event, index) => {
    const next = list.slice()
    next[index] = { ...next[index], [event.target.name]: event.target.value }
    setList(next)
  }

  const referees = onRequest ? ON_REQUEST : list

  useEffect(() => {
    setResumeInfo((current) => ({ ...current, referees }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list, onRequest])

  const onSave = () => {
    setLoading(true)
    BackendApi.updateResume(params.resumeId, { referees }).then(() => {
      setLoading(false)
      toast('Details updated !')
    }, (error) => {
      setLoading(false)
      toast(error?.response?.data?.message || 'Server Error, Please try again!')
    })
  }

  return (
    <div className='p-5 shadow-lg rounded-lg border-t-primary border-t-4 mt-10'>
      <h2 className='font-bold text-lg'>Referees</h2>
      <p>Add people who can confirm your work or studies, such as a lecturer, HOD or SIWES supervisor. Ask them first.</p>

      <label className='mt-5 flex items-center gap-2 rounded-md border p-3 text-sm'>
        <input type='checkbox' checked={onRequest} onChange={(e) => setOnRequest(e.target.checked)} />
        Show &ldquo;References available on request&rdquo; instead of listing referees
      </label>

      {!onRequest && (
        <div>
          {list.map((item, index) => (
            <div key={index} className='grid grid-cols-2 gap-3 border p-3 my-5 rounded-lg'>
              <div className='col-span-2'>
                <label htmlFor={`ref-name-${index}`}>Full name</label>
                <Input id={`ref-name-${index}`} name='name' placeholder='Dr. Halima Abubakar' value={item.name} onChange={(e) => handleChange(e, index)} />
              </div>
              <div>
                <label htmlFor={`ref-position-${index}`}>Position / title</label>
                <Input id={`ref-position-${index}`} name='position' placeholder='Head of Department' value={item.position} onChange={(e) => handleChange(e, index)} />
              </div>
              <div>
                <label htmlFor={`ref-org-${index}`}>Organisation</label>
                <Input id={`ref-org-${index}`} name='organization' value={item.organization} onChange={(e) => handleChange(e, index)} />
              </div>
              <div>
                <label htmlFor={`ref-phone-${index}`}>Phone</label>
                <Input id={`ref-phone-${index}`} name='phone' type='tel' inputMode='tel' placeholder='+234 803 000 0000' value={item.phone} onChange={(e) => handleChange(e, index)} />
              </div>
              <div>
                <label htmlFor={`ref-email-${index}`}>Email</label>
                <Input id={`ref-email-${index}`} name='email' type='email' value={item.email} onChange={(e) => handleChange(e, index)} />
              </div>
              <p className='col-span-2 text-xs text-gray-500'>A name and at least a phone number or email are needed.</p>
            </div>
          ))}
        </div>
      )}

      <div className='mt-5 flex justify-between'>
        <div className='flex gap-2'>
          {!onRequest && (
            <>
              <Button variant='outline' disabled={list.length >= 5} onClick={() => setList([...list, blank()])} className='text-primary'>+ Add Referee</Button>
              <Button variant='outline' disabled={list.length <= 1} onClick={() => setList((current) => current.slice(0, -1))} className='text-primary'>- Remove</Button>
            </>
          )}
        </div>
        <Button disabled={loading} onClick={onSave}>
          {loading ? <LoaderCircle className='animate-spin' /> : 'Save'}
        </Button>
      </div>
    </div>
  )
}

export default Referees
