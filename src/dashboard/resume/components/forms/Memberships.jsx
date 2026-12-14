import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ResumeInfoContext } from '@/context/ResumeInfoContext'
import { LoaderCircle } from 'lucide-react'
import { useContext, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import BackendApi from './../../../../../service/BackendApi'
import YearSelect from '@/components/custom/YearSelect'
import { CURRENT_YEAR } from '@/lib/years'
import { filledMemberships } from '@/lib/resume'
import { toast } from 'sonner'

const blank = () => ({ organization: '', membershipType: '', since: '', memberId: '' })

function Memberships() {
  const { resumeInfo, setResumeInfo } = useContext(ResumeInfoContext)
  const params = useParams()
  const [loading, setLoading] = useState(false)
  const [list, setList] = useState(() => {
    const existing = filledMemberships(resumeInfo?.memberships)
    return existing.length > 0 ? existing.map((item) => ({ ...blank(), ...item })) : [blank()]
  })

  const setField = (index, name, value) => {
    const next = list.slice()
    next[index] = { ...next[index], [name]: value }
    setList(next)
  }

  useEffect(() => {
    setResumeInfo((current) => ({ ...current, memberships: list }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list])

  const onSave = () => {
    setLoading(true)
    BackendApi.updateResume(params.resumeId, { memberships: list }).then(() => {
      setLoading(false)
      toast('Details updated !')
    }, (error) => {
      setLoading(false)
      toast(error?.response?.data?.message || 'Server Error, Please try again!')
    })
  }

  return (
    <div className='p-5 shadow-lg rounded-lg border-t-primary border-t-4 mt-10'>
      <h2 className='font-bold text-lg'>Professional Memberships</h2>
      <p>Professional bodies, societies or clubs you belong to (e.g. NCS, NSE, ICAN student membership). Skip this step if you have none.</p>
      <div>
        {list.map((item, index) => (
          <div key={index} className='grid grid-cols-2 gap-3 border p-3 my-5 rounded-lg'>
            <div className='col-span-2'>
              <label htmlFor={`mem-org-${index}`}>Organisation / professional body</label>
              <Input id={`mem-org-${index}`} placeholder='Nigeria Computer Society (NCS)' value={item.organization} onChange={(e) => setField(index, 'organization', e.target.value)} />
            </div>
            <div>
              <label htmlFor={`mem-type-${index}`}>Membership type / grade</label>
              <Input id={`mem-type-${index}`} placeholder='Student Member' value={item.membershipType} onChange={(e) => setField(index, 'membershipType', e.target.value)} />
            </div>
            <div>
              <label htmlFor={`mem-since-${index}`}>Member since</label>
              <YearSelect id={`mem-since-${index}`} max={CURRENT_YEAR} placeholder='Year (optional)' value={item.since} onChange={(year) => setField(index, 'since', year)} />
            </div>
            <div className='col-span-2'>
              <label htmlFor={`mem-id-${index}`}>Membership number (optional)</label>
              <Input id={`mem-id-${index}`} value={item.memberId} onChange={(e) => setField(index, 'memberId', e.target.value)} />
            </div>
          </div>
        ))}
      </div>
      <div className='flex justify-between'>
        <div className='flex gap-2'>
          <Button variant='outline' onClick={() => setList([...list, blank()])} className='text-primary'>+ Add Membership</Button>
          <Button variant='outline' disabled={list.length <= 1} onClick={() => setList((current) => current.slice(0, -1))} className='text-primary'>- Remove</Button>
        </div>
        <Button disabled={loading} onClick={onSave}>
          {loading ? <LoaderCircle className='animate-spin' /> : 'Save'}
        </Button>
      </div>
    </div>
  )
}

export default Memberships
