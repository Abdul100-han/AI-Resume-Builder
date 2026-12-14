import { useState } from 'react'
import PersonalDetail from './forms/PersonalDetail'
import { Button } from '@/components/ui/button'
import { ArrowLeft, ArrowRight, Home } from 'lucide-react'
import Summery from './forms/Summery';
import Experience from './forms/Experience';
import Education from './forms/Education';
import Skills from './forms/Skills';
import Certifications from './forms/Certifications';
import Projects from './forms/Projects';
import Referees from './forms/Referees';
import Memberships from './forms/Memberships';
import Hobbies from './forms/Hobbies';
import { Link, Navigate, useParams } from 'react-router-dom';
import ThemeColor from './ThemeColor';
import TemplateSelector from './TemplateSelector';

// Editor steps in order. After the last one, "Next" opens the finished CV (view / PDF).
// Steps that gate "Next" until saved receive enabledNext.
const STEPS = [
  { title: 'Personal details', render: (enabledNext) => <PersonalDetail enabledNext={enabledNext} /> },
  { title: 'Summary', render: (enabledNext) => <Summery enabledNext={enabledNext} /> },
  { title: 'Experience', render: () => <Experience /> },
  { title: 'Education', render: () => <Education /> },
  { title: 'Skills', render: () => <Skills /> },
  { title: 'Certifications', render: () => <Certifications /> },
  { title: 'Projects', render: () => <Projects /> },
  { title: 'Referees', render: () => <Referees /> },
  { title: 'Memberships', render: () => <Memberships /> },
  { title: 'Hobbies', render: () => <Hobbies /> },
]

function FormSection() {
  const [activeFormIndex,setActiveFormIndex]=useState(1);
  const [enableNext,setEnableNext]=useState(true);
  const {resumeId}=useParams();

  if (activeFormIndex > STEPS.length) {
    return <Navigate to={'/my-resume/'+resumeId+"/view"}/>
  }
  const step = STEPS[activeFormIndex - 1]
  const last = activeFormIndex === STEPS.length

  return (
    <div>
        <div className='flex justify-between items-center'>
          <div className='flex gap-5'>
            <Link to={"/dashboard"}>
          <Button aria-label='Back to dashboard'><Home/></Button>
          </Link>
          <ThemeColor/>
          <TemplateSelector/>

          </div>
          <div className='flex gap-2'>
            {activeFormIndex>1
            &&<Button size="sm" aria-label='Previous step'
            onClick={()=>setActiveFormIndex(activeFormIndex-1)}> <ArrowLeft/> </Button> }
            <Button
            disabled={!enableNext}
            className="flex gap-2" size="sm"
            onClick={()=>setActiveFormIndex(activeFormIndex+1)}
            > {last ? 'Finish' : 'Next'}
            <ArrowRight/> </Button>
          </div>
        </div>
        <p className='mt-4 text-xs font-medium uppercase tracking-wide text-gray-500'>
          Step {activeFormIndex} of {STEPS.length}: {step.title}
          {!last && <span className='normal-case tracking-normal'> · Next: {STEPS[activeFormIndex].title}</span>}
        </p>
        {/* key: each step mounts fresh from the shared CV state. */}
        <div key={activeFormIndex}>
          {step.render((v)=>setEnableNext(v))}
        </div>
    </div>
  )
}

export default FormSection
