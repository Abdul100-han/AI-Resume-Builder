import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import React, { useContext, useEffect, useState } from 'react'
import RichTextEditor from '../RichTextEditor'
import { ResumeInfoContext } from '@/context/ResumeInfoContext'
import { useParams } from 'react-router-dom'
import BackendApi from './../../../../../service/BackendApi'
import { toast } from 'sonner'
import CvDateInput from '@/components/custom/CvDateInput'
import { isEndBeforeStart } from '@/lib/years'
import { LoaderCircle } from 'lucide-react'

const formField={
    title:'',
    companyName:'',
    city:'',
    state:'',
    startDate:'',
    endDate:'',
    workSummery:'',

}
function Experience() {
    const {resumeInfo,setResumeInfo}=useContext(ResumeInfoContext);
    const [experinceList,setExperinceList]=useState(() => {
        const existing = resumeInfo?.experience ?? resumeInfo?.Experience ?? []
        return existing.length > 0 ? existing : [{ ...formField }]
    });
    const params=useParams();
    const [loading,setLoading]=useState(false);

    const handleChange=(index,event)=>{
        const newEntries=experinceList.slice();
        const {name,value}=event.target;
        newEntries[index][name]=value;
        console.log(newEntries)
        setExperinceList(newEntries);
    }

    const AddNewExperience=()=>{
    
        setExperinceList([...experinceList,{
            title:'',
            companyName:'',
            city:'',
            state:'',
            startDate:'',
            endDate:'',
            workSummery:'',
        }])
    }

    const RemoveExperience=()=>{
        setExperinceList(experinceList=>experinceList.slice(0,-1))
    }

    const handleRichTextEditor=(e,name,index)=>{
        const newEntries=experinceList.slice();
        newEntries[index][name]=e.target.value;
       
        setExperinceList(newEntries);
    }

    useEffect(()=>{
        setResumeInfo({
            ...resumeInfo,
            experience: experinceList ?? []
        });
     
    },[experinceList]);


    const onSave=()=>{
        setLoading(true)
        const experience = (experinceList ?? []).map(({ id, ...rest }) => ({
            ...rest,
            currentlyWorking: Boolean(rest.currentlyWorking),
            endDate: rest.currentlyWorking ? '' : rest.endDate,
        }))

        BackendApi.updateResume(params?.resumeId, { experience }).then(()=>{
            setLoading(false);
            toast('Details updated !')
        },(error) => {
            setLoading(false);
            toast(error?.response?.data?.message || 'Server Error, Please try again!')
        })

    }
  return (
    <div>
        <div className='p-5 shadow-lg rounded-lg border-t-primary border-t-4 mt-10'>
        <h2 className='font-bold text-lg'>Professional Experience</h2>
        <p>Add Your previous Job experience</p>
        <div>
            {(experinceList ?? []).map((item,index)=>(
                <div key={index}>
                    <div className='grid grid-cols-2 gap-3 border p-3 my-5 rounded-lg'>
                        <div>
                            <label className='text-xs'>Position Title</label>
                            <Input name="title" 
                            onChange={(event)=>handleChange(index,event)}
                            defaultValue={item?.title}
                            />
                        </div>
                        <div>
                            <label className='text-xs'>Company Name</label>
                            <Input name="companyName" 
                            onChange={(event)=>handleChange(index,event)}
                            defaultValue={item?.companyName} />
                        </div>
                        <div>
                            <label className='text-xs'>City</label>
                            <Input name="city" 
                            onChange={(event)=>handleChange(index,event)} 
                            defaultValue={item?.city}/>
                        </div>
                        <div>
                            <label className='text-xs'>State</label>
                            <Input name="state" 
                            onChange={(event)=>handleChange(index,event)}
                            defaultValue={item?.state}
                             />
                        </div>
                        <div>
                            <label className='text-xs'>Start Date</label>
                            <CvDateInput label='Start date' value={item?.startDate}
                            onChange={(value)=>handleChange(index,{ target: { name: 'startDate', value } })} />
                        </div>
                        <div>
                            <label className='text-xs'>End Date</label>
                            <CvDateInput label='End date'
                            value={item?.currentlyWorking ? '' : (item?.endDate || '')}
                            disabled={!!item?.currentlyWorking}
                            onChange={(value)=>handleChange(index,{ target: { name: 'endDate', value } })} />
                        </div>
                        {!item?.currentlyWorking && isEndBeforeStart(item?.startDate, item?.endDate) && (
                            <p className='col-span-2 -mt-1 text-xs text-red-600'>The end date is before the start date.</p>
                        )}
                        <div className='col-span-2 flex items-center gap-2'>
                            <input
                            id={`currently-working-${index}`}
                            type="checkbox"
                            checked={!!item?.currentlyWorking}
                            onChange={(event)=>{
                                const newEntries=experinceList.slice();
                                newEntries[index].currentlyWorking=event.target.checked;
                                if(event.target.checked) newEntries[index].endDate='';
                                setExperinceList(newEntries);
                            }}
                            />
                            <label htmlFor={`currently-working-${index}`} className='text-xs'>Currently working here</label>
                        </div>
                        <div className='col-span-2'>
                           {/* Work Summery  */}
                           <RichTextEditor
                           index={index}
                           defaultValue={item?.workSummery}
                           onRichTextEditorChange={(event)=>handleRichTextEditor(event,'workSummery',index)}  />
                        </div>
                    </div>
                </div>
            ))}
        </div>
        <div className='flex justify-between'>
            <div className='flex gap-2'>
            <Button variant="outline" onClick={AddNewExperience} className="text-primary"> + Add More Experience</Button>
            <Button variant="outline" onClick={RemoveExperience} className="text-primary"> - Remove</Button>

            </div>
            <Button disabled={loading} onClick={()=>onSave()}>
            {loading?<LoaderCircle className='animate-spin' />:'Save'}    
            </Button>
        </div>
        </div>
    </div>
  )
}

export default Experience