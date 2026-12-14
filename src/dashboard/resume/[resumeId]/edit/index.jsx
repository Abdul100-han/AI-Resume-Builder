import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import FormSection from '../../components/FormSection';
import ResumePreview from '../../components/ResumePreview';
import { ResumeInfoContext } from '@/context/ResumeInfoContext';
import BackendApi from './../../../../../service/BackendApi';
import { normalizeResume } from '@/lib/resume';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';

function EditResume() {
    const {resumeId}=useParams();
    const [resumeInfo,setResumeInfo]=useState();
    const {user}=useAuth();
    useEffect(()=>{
       
        GetResumeInfo();
    },[])


    const GetResumeInfo=()=>{
        BackendApi.getResumeById(resumeId).then(resp=>{
          setResumeInfo(normalizeResume(resp.data));
        }).catch(()=>{
          toast('Could not load this resume.')
        })
    }

  // The CV is loaded through the public share endpoint, so check ownership here too.
  // (The server already refuses saves to a CV the student does not own.)
  if (resumeInfo && resumeInfo.userId !== user?.id) {
    return (
      <div className='p-10 text-center'>
        <h2 className='text-xl font-semibold'>You can only edit your own CVs</h2>
        <p className='mt-2 text-gray-500'>This CV belongs to another account. You can still view it.</p>
        <div className='mt-6 flex justify-center gap-3'>
          <Link to={'/my-resume/'+resumeId+'/view'}><Button variant='outline'>View CV</Button></Link>
          <Link to='/dashboard'><Button>My resumes</Button></Link>
        </div>
      </div>
    )
  }

  return (
    <ResumeInfoContext.Provider value={{resumeInfo,setResumeInfo}}>
    <div className='grid grid-cols-1 md:grid-cols-2 p-10 gap-10'>
        {/* Form Section  */}
          <FormSection key={resumeInfo?.id || 'loading'} />
        {/* Preview Section  */}
         <ResumePreview/>
    </div>
    </ResumeInfoContext.Provider>
  )
}

export default EditResume