import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, useNavigate, useLocation, useParams, Link } from 'react-router-dom';
import { Home, Sparkles, Heart, Bookmark, User, ChevronRight, Menu, Share2, Copy, Save, CheckCircle, AlertTriangle } from 'lucide-react';
import { Button, TextInput, Select, Card, Modal, SkeletonLoader, Badge, Tabs, Accordion, ReadableContent, RESULT_BODY_CLASS } from './components/UI';
import { generateSajuResult, generateMatchResult } from './services/geminiService';
import { getSavedResults, saveResult, deleteSavedResult, renameSavedResult, getSavedResultById, getAuthState, setAuthState, getLanguageSetting, setLanguageSetting, getTextSizeSetting, setTextSizeSetting, clearAllData } from './services/storage';
import { Gender, CalendarType, RelationType, UserProfile, MatchProfile, SajuResult, SectionContent } from './types';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

// --- Global Context for State Sharing ---
interface AppState {
  sajuProfile: UserProfile;
  matchProfile: MatchProfile;
  savedResults: SajuResult[];
}

const initialSajuProfile: UserProfile = {
  name: '',
  gender: Gender.MALE,
  birthDate: '',
  calendarType: CalendarType.SOLAR,
  birthTime: '',
  birthCity: '',
  job: ''
};

const initialMatchProfile: MatchProfile = {
  relationType: RelationType.COUPLE,
  personA: { ...initialSajuProfile },
  personB: { ...initialSajuProfile, name: '' }
};



// --- Screens ---

const HomeScreen = () => {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 space-y-8 max-w-result mx-auto text-center">
      <div className="space-y-4">
        <h1 className="text-4xl font-extrabold text-text-primary tracking-tight leading-tight">사주/궁합,<br />읽기 쉬운 해석</h1>
        <p className="text-text-secondary text-lg">복잡한 해석은 줄이고, 필요한 핵심만<br />한눈에 읽어보세요.</p>
      </div>

      <div className="w-full grid gap-4">
        <div className="bg-white p-6 rounded-[18px] shadow-card border border-border flex flex-col gap-4">
          <Button 
            variant="primary" 
            label="사주 보기" className="w-full text-lg h-[52px]" onClick={() => navigate('/saju/input')}
          />
          <Button 
            variant="tertiary" 
            label="궁합 보기" className="w-full text-lg h-[52px]" onClick={() => navigate('/match/input')}
          />
        </div>
      </div>

      <p className="text-[12px] text-text-tertiary">본 서비스는 오락/참고용이며 중요한 의사결정의 근거로 사용하지 마세요.</p>
    </div>
  );
};

const SajuInputScreen = ({ profile, setProfile }: { profile: UserProfile, setProfile: (p: UserProfile) => void }) => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  type RequiredField = 'gender' | 'birthDate' | 'calendarType' | 'birthTime' | 'birthCity';
  const requiredFields: RequiredField[] = ['gender', 'birthDate', 'calendarType', 'birthTime', 'birthCity'];
  const fieldIds: Record<RequiredField, string> = {
    gender: 'field-gender',
    birthDate: 'field-birthDate',
    calendarType: 'field-calendarType',
    birthTime: 'field-birthTime',
    birthCity: 'field-birthCity'
  };
  const [errors, setErrors] = useState<Partial<Record<RequiredField, string>>>({});
  const [formError, setFormError] = useState('');
  const [saveConsent, setSaveConsent] = useState(false);

  const updateField = (field: keyof UserProfile, value: any) => {
    setProfile({ ...profile, [field]: value });
    if (requiredFields.includes(field as RequiredField)) {
      setErrors(prev => ({ ...prev, [field as RequiredField]: undefined }));
    }
    if (formError) setFormError('');
  };

  const validateStep = (currentStep: number) => {
    const nextErrors: Partial<Record<RequiredField, string>> = {};

    if (currentStep === 1) {
      if (!profile.gender) nextErrors.gender = '성별을 선택해 주세요.';
      if (!profile.birthDate) nextErrors.birthDate = '생년월일을 입력해 주세요.';
      if (!profile.calendarType) nextErrors.calendarType = '양력/음력을 선택해 주세요.';
    }

    if (currentStep === 2) {
      if (!profile.birthTime) nextErrors.birthTime = '출생 시각을 입력하거나 모름을 선택해 주세요.';
      if (!profile.birthCity || !profile.birthCity.trim()) nextErrors.birthCity = '태어난 도시를 입력해 주세요.';
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setFormError('필수 항목을 입력해 주세요.');
      const firstKey = Object.keys(nextErrors)[0] as RequiredField | undefined;
      if (firstKey) {
        const target = document.getElementById(fieldIds[firstKey]);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if ('focus' in target) (target as HTMLElement).focus();
        }
      }
      return false;
    }

    setFormError('');
    return true;
  };

  const handleNext = () => {
  if (!validateStep(step)) return;
  if (step === 1) {
    setStep(2);
  } else {
    navigate('/result/new?type=saju');
  }
};

  return (
    <div className="max-w-input mx-auto px-4 py-6 pb-24">
      <div className="mb-6 space-y-2">
  <div className="flex items-center gap-2">
    <div className={`h-1 flex-1 rounded-full ${step >= 1 ? 'bg-brand-primary' : 'bg-border'}`} />
    <div className={`h-1 flex-1 rounded-full ${step >= 2 ? 'bg-brand-primary' : 'bg-border'}`} />
  </div>
  <div className="flex items-center justify-between text-caption text-text-tertiary">
    <span className={step >= 1 ? 'text-text-secondary font-semibold' : ''}>1 기본정보</span>
    <span className={step >= 2 ? 'text-text-secondary font-semibold' : ''}>2 출생정보</span>
  </div>
</div>

<h2 className="text-2xl font-bold mb-6">{step === 1 ? "기본 정보 입력" : "출생 정보 입력"}</h2>
{formError && (
  <div className="mb-4 flex items-center gap-2 rounded-lg border border-state-error/30 bg-state-error/5 px-3 py-2 text-state-error text-caption">
    <AlertTriangle size={14} />
    <span>{formError}</span>
  </div>
)}

      <div className="space-y-6 bg-white p-6 rounded-[18px] border border-border shadow-sm">
        {step === 1 ? (
          <>
            <TextInput
              label="이름 (선택)"
              placeholder="예: 홍길동"
              value={profile.name}
              onChange={e => updateField('name', e.target.value)}
            />
            <Select
              label="성별"
              id="field-gender"
              error={errors.gender}
              value={profile.gender}
              onChange={e => updateField('gender', e.target.value)}
              options={[
                { value: Gender.MALE, label: '남성' },
                { value: Gender.FEMALE, label: '여성' }
              ]}
            />
            <div className="flex gap-2">
              <TextInput
                type="date"
                id="field-birthDate"
                error={errors.birthDate}
                label="생년월일"
                className="flex-1"
                value={profile.birthDate}
                onChange={e => updateField('birthDate', e.target.value)}
              />
              <Select
                label="양력/음력"
                className="w-24"
                id="field-calendarType"
                error={errors.calendarType}
                value={profile.calendarType}
                onChange={e => updateField('calendarType', e.target.value)}
                options={[
                  { value: CalendarType.SOLAR, label: '양력' },
                  { value: CalendarType.LUNAR, label: '음력' }
                ]}
              />
            </div>
          </>
        ) : (
          <>
             <div className="flex flex-col gap-1.5 w-full">
  <div className="flex items-center justify-between">
    <label htmlFor="field-birthTime" className="text-[13px] font-semibold text-text-secondary">출생 시각</label>
    {profile.birthTime === 'unknown' && <Badge type="warning" label="출생시간 미확인" />}
  </div>
  <div className="flex gap-2">
    <input
      id="field-birthTime"
      type="time"
      className={`h-[44px] flex-1 rounded-[10px] border px-3 text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info focus-visible:border-state-info ${errors.birthTime ? 'border-state-error' : 'border-border'}`}
      value={profile.birthTime === 'unknown' ? '' : profile.birthTime}
      disabled={profile.birthTime === 'unknown'}
      aria-invalid={errors.birthTime ? true : undefined}
      onChange={e => updateField('birthTime', e.target.value)}
    />
    <button
      type="button"
      aria-pressed={profile.birthTime === 'unknown'}
      className={`h-[44px] min-w-[44px] px-3 text-[13px] rounded-[10px] border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info ${profile.birthTime === 'unknown' ? 'bg-text-primary text-white border-text-primary' : 'bg-white border-border text-text-secondary'}`}
      onClick={() => updateField('birthTime', profile.birthTime === 'unknown' ? '' : 'unknown')}
    >
      모름
    </button>
  </div>
  {errors.birthTime && (
    <span className="text-state-error flex items-center gap-1 text-caption">
      <AlertTriangle size={12} /> {errors.birthTime}
    </span>
  )}
</div>

<TextInput label="태어난 도시" placeholder="예: 서울, 부산, 대구" id="field-birthCity" error={errors.birthCity} value={profile.birthCity} onChange={e => updateField('birthCity', e.target.value)} />
            <TextInput label="직업 (선택)" placeholder="예: 개발자, 학생" value={profile.job} onChange={e => updateField('job', e.target.value)} />
          </>
        )}
      </div>

      <div className="mt-6 rounded-[14px] border border-border bg-surface p-4">
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            checked={saveConsent}
            onChange={e => setSaveConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-border text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info"
          />
          <span className="text-body text-text-secondary">결과 저장을 위해 입력값을 계정에 저장합니다.</span>
        </label>
        <p className="mt-2 text-caption text-text-tertiary">분석 목적 외 사용 없음 / 언제든 삭제 가능</p>
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/80 backdrop-blur-md border-t border-border z-10 md:static md:bg-transparent md:border-0 md:mt-8">
        <div className="max-w-input mx-auto">
           <Button variant="primary" label={step === 1 ? "다음" : "분석 시작"} className="w-full" onClick={handleNext} />
        </div>
      </div>
    </div>
  );
};

const MatchInputScreen = ({ profile, setProfile }: { profile: MatchProfile, setProfile: (p: MatchProfile) => void }) => {
  const navigate = useNavigate();
  const [step, setStep] = useState<'A' | 'B'>('A');
  type PersonKey = 'A' | 'B';
  type RequiredField = 'gender' | 'birthDate' | 'calendarType' | 'birthTime' | 'birthCity';
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

  const fieldIds: Record<'relationType' | PersonKey, Record<RequiredField, string>> = {
    relationType: {
      gender: 'field-relationType',
      birthDate: 'field-relationType',
      calendarType: 'field-relationType',
      birthTime: 'field-relationType',
      birthCity: 'field-relationType'
    },
    A: {
      gender: 'field-A-gender',
      birthDate: 'field-A-birthDate',
      calendarType: 'field-A-calendarType',
      birthTime: 'field-A-birthTime',
      birthCity: 'field-A-birthCity'
    },
    B: {
      gender: 'field-B-gender',
      birthDate: 'field-B-birthDate',
      calendarType: 'field-B-calendarType',
      birthTime: 'field-B-birthTime',
      birthCity: 'field-B-birthCity'
    }
  };

  const currentPerson = step === 'A' ? profile.personA : profile.personB;

  const updateRelationType = (value: RelationType) => {
    setProfile({ ...profile, relationType: value });
    setErrors(prev => ({ ...prev, relationType: '' }));
    if (formError) setFormError('');
  };

  const updatePersonField = (field: keyof UserProfile, value: any) => {
    const key = step === 'A' ? 'personA' : 'personB';
    setProfile({ ...profile, [key]: { ...currentPerson, [field]: value } });
    const errorKey = `${step}.${field}`;
    if (errors[errorKey]) {
      setErrors(prev => ({ ...prev, [errorKey]: '' }));
    }
    if (formError) setFormError('');
  };

  const validateCurrentStep = () => {
    const nextErrors: Record<string, string> = {};
    if (!profile.relationType) nextErrors.relationType = '관계를 선택해 주세요.';

    if (!currentPerson.gender) nextErrors[`${step}.gender`] = '성별을 선택해 주세요.';
    if (!currentPerson.birthDate) nextErrors[`${step}.birthDate`] = '생년월일을 입력해 주세요.';
    if (!currentPerson.calendarType) nextErrors[`${step}.calendarType`] = '양력/음력을 선택해 주세요.';
    if (!currentPerson.birthTime) nextErrors[`${step}.birthTime`] = '출생 시각을 입력하거나 모름을 선택해 주세요.';
    if (!currentPerson.birthCity || !currentPerson.birthCity.trim()) nextErrors[`${step}.birthCity`] = '태어난 도시를 입력해 주세요.';

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setFormError('필수 항목을 입력해 주세요.');
      const firstKey = Object.keys(nextErrors)[0];
      if (firstKey) {
        if (firstKey === 'relationType') {
          const target = document.getElementById('field-relationType');
          if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            (target as HTMLElement).focus();
          }
        } else {
          const [personKey, fieldKey] = firstKey.split('.') as [PersonKey, RequiredField];
          const target = document.getElementById(fieldIds[personKey][fieldKey]);
          if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            (target as HTMLElement).focus();
          }
        }
      }
      return false;
    }

    setFormError('');
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    if (step === 'A') {
      setStep('B');
    } else {
      navigate('/result/new?type=match');
    }
  };

  const relationOptions = [
    { value: RelationType.COUPLE, label: RelationType.COUPLE },
    { value: RelationType.MARRIED, label: RelationType.MARRIED },
    { value: RelationType.FRIEND, label: RelationType.FRIEND },
    { value: RelationType.COLLEAGUE, label: RelationType.COLLEAGUE },
    { value: RelationType.OTHER, label: RelationType.OTHER }
  ];

  return (
    <div className="max-w-input mx-auto px-4 py-6 pb-24">
      <div className="mb-6 space-y-2">
        <div className="flex items-center gap-2">
          <div className={`h-1 flex-1 rounded-full ${step === 'A' || step === 'B' ? 'bg-brand-primary' : 'bg-border'}`} />
          <div className={`h-1 flex-1 rounded-full ${step === 'B' ? 'bg-brand-primary' : 'bg-border'}`} />
        </div>
        <div className="flex items-center justify-between text-caption text-text-tertiary">
          <span className={step === 'A' ? 'text-text-secondary font-semibold' : ''}>1 A 정보</span>
          <span className={step === 'B' ? 'text-text-secondary font-semibold' : ''}>2 B 정보</span>
        </div>
      </div>

      <h2 className="text-2xl font-bold mb-6">{step === 'A' ? 'A 정보 입력' : 'B 정보 입력'}</h2>
      {formError && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-state-error/30 bg-state-error/5 px-3 py-2 text-state-error text-caption">
          <AlertTriangle size={14} />
          <span>{formError}</span>
        </div>
      )}

      <div className="space-y-6 bg-white p-6 rounded-[18px] border border-border shadow-sm">
        <Select
          id="field-relationType"
          label="관계"
          value={profile.relationType}
          error={errors.relationType}
          onChange={e => updateRelationType(e.target.value as RelationType)}
          options={relationOptions}
        />

        <div className="text-sm font-semibold text-text-secondary">{step} 정보</div>

        <TextInput
          label="이름 (선택)"
          placeholder="이름"
          value={currentPerson.name}
          onChange={e => updatePersonField('name', e.target.value)}
        />
        <Select
          id={step === 'A' ? 'field-A-gender' : 'field-B-gender'}
          label="성별"
          value={currentPerson.gender}
          error={errors[`${step}.gender`]}
          onChange={e => updatePersonField('gender', e.target.value)}
          options={[{ value: Gender.MALE, label: '남성' }, { value: Gender.FEMALE, label: '여성' }]}
        />
        <div className="flex gap-2">
          <TextInput
            id={step === 'A' ? 'field-A-birthDate' : 'field-B-birthDate'}
            type="date"
            label="생년월일"
            className="flex-1"
            error={errors[`${step}.birthDate`]}
            value={currentPerson.birthDate}
            onChange={e => updatePersonField('birthDate', e.target.value)}
          />
          <Select
            id={step === 'A' ? 'field-A-calendarType' : 'field-B-calendarType'}
            label="양력/음력"
            className="w-24"
            value={currentPerson.calendarType}
            error={errors[`${step}.calendarType`]}
            onChange={e => updatePersonField('calendarType', e.target.value)}
            options={[{ value: CalendarType.SOLAR, label: '양력' }, { value: CalendarType.LUNAR, label: '음력' }]}
          />
        </div>

        <div className="flex flex-col gap-1.5 w-full">
          <div className="flex items-center justify-between">
            <label htmlFor={step === 'A' ? 'field-A-birthTime' : 'field-B-birthTime'} className="text-[13px] font-semibold text-text-secondary">출생 시각</label>
            {currentPerson.birthTime === 'unknown' && <Badge type="warning" label="출생시간 미확인" />}
          </div>
          <div className="flex gap-2">
            <input
              id={step === 'A' ? 'field-A-birthTime' : 'field-B-birthTime'}
              type="time"
              className={`h-[44px] flex-1 rounded-[10px] border px-3 text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info focus-visible:border-state-info ${errors[`${step}.birthTime`] ? 'border-state-error' : 'border-border'}`}
              value={currentPerson.birthTime === 'unknown' ? '' : currentPerson.birthTime}
              disabled={currentPerson.birthTime === 'unknown'}
              aria-invalid={errors[`${step}.birthTime`] ? true : undefined}
              onChange={e => updatePersonField('birthTime', e.target.value)}
            />
            <button
              type="button"
              aria-pressed={currentPerson.birthTime === 'unknown'}
              className={`h-[44px] min-w-[44px] px-3 text-[13px] rounded-[10px] border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info ${currentPerson.birthTime === 'unknown' ? 'bg-text-primary text-white border-text-primary' : 'bg-white border-border text-text-secondary'}`}
              onClick={() => updatePersonField('birthTime', currentPerson.birthTime === 'unknown' ? '' : 'unknown')}
            >
              모름
            </button>
          </div>
          {errors[`${step}.birthTime`] && (
            <span className="text-state-error flex items-center gap-1 text-caption">
              <AlertTriangle size={12} /> {errors[`${step}.birthTime`]}
            </span>
          )}
        </div>

        <TextInput
          id={step === 'A' ? 'field-A-birthCity' : 'field-B-birthCity'}
          label="태어난 도시"
          placeholder="예: 서울, 부산, 대구"
          error={errors[`${step}.birthCity`]}
          value={currentPerson.birthCity}
          onChange={e => updatePersonField('birthCity', e.target.value)}
        />
        <TextInput
          label="직업 (선택)"
          placeholder="예: 개발자, 학생"
          value={currentPerson.job}
          onChange={e => updatePersonField('job', e.target.value)}
        />
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/80 backdrop-blur-md border-t border-border z-10 md:static md:bg-transparent md:border-0 md:mt-8">
        <div className="max-w-input mx-auto">
          <Button
            variant="primary"
            label={step === 'A' ? '다음' : '궁합 분석 시작'}
            className="w-full"
            onClick={handleNext}
          />
        </div>
      </div>
    </div>
  );
};
// --- Result Components ---

const ResultSectionCard = ({ id, data }: { id: string, data: SectionContent }) => {
  if (!data) return null;
  const cautionText = data.warning || "해석은 참고용이며 개인차가 있습니다.";

  return (
    <div id={id} className="scroll-mt-20">
      <Card title={data.title} className="mb-4">
        <ReadableContent className="space-y-4">
          <div className="p-3 bg-brand-primary/10 rounded-lg">
            <div className="text-caption text-text-secondary mb-1">{"결론"}</div>
            <p className={`${RESULT_BODY_CLASS} font-semibold text-text-primary`}>{data.conclusion}</p>
          </div>

          <div>
            <div className="text-small font-semibold text-text-secondary mb-2">{"근거"}</div>
            <ul className={`space-y-1 ${RESULT_BODY_CLASS}`}>
              {data.reasons.map((r, i) => (
                <li key={i} className="pl-3 border-l-2 border-brand-primary/50">{r}</li>
              ))}
            </ul>
          </div>

          <div>
            <div className="text-small font-semibold text-text-secondary mb-2">{"팁"}</div>
            <ul className={`list-disc list-inside space-y-1 ${RESULT_BODY_CLASS}`}>
              {data.tips.map((t, i) => <li key={i}>{t}</li>)}
            </ul>
          </div>

          <div className="text-caption text-text-tertiary">{"주의"}: {cautionText}</div>
        </ReadableContent>
      </Card>
    </div>
  );
};

const FiveElementsChart = ({ data }: { data: any }) => {
  const chartData = [
    { name: '목(木)', value: data.wood, color: '#34D399' }, // Green
    { name: '화(火)', value: data.fire, color: '#F87171' }, // Red
    { name: '토(土)', value: data.earth, color: '#FBBF24' }, // Yellow
    { name: '금(金)', value: data.metal, color: '#9CA3AF' }, // Gray
    { name: '수(水)', value: data.water, color: '#60A5FA' }, // Blue
  ];

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
          <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
          <YAxis fontSize={12} tickLine={false} axisLine={false} />
          <Tooltip cursor={{fill: 'transparent'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}} />
          <Bar dataKey="value" radius={[4, 4, 0, 0]}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

const ResultScreen = ({ sajuProfile, matchProfile, presetResult, readOnly }: { sajuProfile: UserProfile, matchProfile: MatchProfile, presetResult?: SajuResult, readOnly?: boolean }) => {
  const { search } = useLocation();
  const type = new URLSearchParams(search).get('type');
  const [result, setResult] = useState<SajuResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [isSaved, setIsSaved] = useState(false);
  const [isAuthed, setIsAuthed] = useState(() => getAuthState());
  const [authOpen, setAuthOpen] = useState(false);
  const [pendingSave, setPendingSave] = useState(false);

  useEffect(() => {
  if (presetResult) {
    setResult(presetResult);
    setLoading(false);
    setError('');
    setIsSaved(true);
    return;
  }

  const fetchData = async () => {
    setLoading(true);
    setIsSaved(false);
    setError('');
    try {
      let res: SajuResult;
      if (type === 'match') {
        res = await generateMatchResult(matchProfile);
      } else {
        res = await generateSajuResult(sajuProfile);
      }
      setResult(res);
      setIsSaved(false);
    } catch (err: any) {
      console.error(err);
      setError("분석 중 오류가 발생했습니다. 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  };
  fetchData();
}, [type, presetResult]); // Ideally depend on profile changes too, but for simplicity

  if (loading) return <div className="min-h-screen pt-10"><SkeletonLoader text={type === 'match' ? "궁합 분석 중..." : "사주 분석 중..."} /></div>;
  
  if (error) return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
      <AlertTriangle size={48} className="text-state-error" />
      <p className="text-text-secondary font-medium">{error}</p>
      <Button label="다시 시도" onClick={() => window.location.reload()} />
    </div>
  );

  if (!result) return null;

  const scrollTo = (id: string) => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth' });
};

const performSave = () => {
  if (!result) return;
  saveResult(result);
  setIsSaved(true);
};

const handleSave = () => {
  if (!result || readOnly) return;
  if (!isAuthed) {
    setPendingSave(true);
    setAuthOpen(true);
    return;
  }
  performSave();
};

const handleCopy = async () => {
  if (!result) return;
  const content = `${result.userName} 결과\n${result.summary}`;
  if (navigator?.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(content);
    } catch {
      // no-op
    }
  }
};

const handleShare = async () => {
  if (!result) return;
  const shareData = { title: 'SajuMatch', text: result.summary };
  // @ts-ignore
  if (navigator?.share) {
    try {
      // @ts-ignore
      await navigator.share(shareData);
      return;
    } catch {
      // fall back to copy
    }
  }
  await handleCopy();
};

const handleLogin = () => {
  setIsAuthed(true);
  setAuthState(true);
  setAuthOpen(false);
  if (pendingSave) {
    setPendingSave(false);
    performSave();
  }
};

const tabItems = [
  { key: 'all', label: "전체" },
  { key: 'summary', label: "핵심요약" },
  { key: 'detail', label: "세부" },
  { key: 'advice', label: "조언" }
];

const sectionItems = [
  { id: 'personality', data: result.sections.personality },
  { id: 'careerWealth', data: result.sections.careerWealth },
  { id: 'relationship', data: result.sections.relationship },
  { id: 'health', data: result.sections.health },
  { id: 'yearly', data: result.sections.yearly },
  { id: 'advice', data: result.sections.advice }
];

const visibleSections = sectionItems.filter(item => {
  if (activeTab === 'summary') return false;
  if (activeTab === 'advice') return item.id === 'advice';
  if (activeTab === 'detail') return item.id !== 'advice';
  return true;
});

const showTraditional = activeTab === 'all' || activeTab === 'detail';

return (
    <div className="max-w-result mx-auto pb-24 px-4">
      {/* Header */}
      <div className="py-6 space-y-4">
  <h1 className="text-2xl font-bold">{result.userName}{"의 결과"}</h1>
  <div className="flex gap-2">
    {result.isBirthTimeUnknown && <Badge type="warning" label="출생시간 미확인" />}
    {isSaved && <Badge type="info" label="저장됨" />}
  </div>
  <Card className="bg-gradient-to-br from-brand-primary/20 to-surface border-brand-primary/30">
    <ReadableContent>
      <p
        className={`${RESULT_BODY_CLASS} font-medium text-text-primary`}
        style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
      >
        {result.summary}
      </p>
    </ReadableContent>
  </Card>
  <div className="flex gap-2 pt-2">
    <Button variant="tertiary" className="flex-1 text-sm" label="저장" onClick={handleSave} disabled={readOnly} />
    <Button variant="tertiary" className="flex-1 text-sm" label="복사" onClick={handleCopy} />
    <Button variant="tertiary" className="flex-1 text-sm" label="공유" onClick={handleShare} />
  </div>
</div>

{/* TOC */}
<Card className="mb-6">
  <h3 className="font-bold text-sm text-text-secondary mb-3 px-1">{"목차"}</h3>
  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
    <button onClick={() => scrollTo('personality')} className="text-left text-sm h-11 px-3 hover:bg-surface rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info">{"성격"}</button>
    <button onClick={() => scrollTo('careerWealth')} className="text-left text-sm h-11 px-3 hover:bg-surface rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info">{"직업·재물"}</button>
    <button onClick={() => scrollTo('relationship')} className="text-left text-sm h-11 px-3 hover:bg-surface rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info">{"연애·관계"}</button>
    <button onClick={() => scrollTo('health')} className="text-left text-sm h-11 px-3 hover:bg-surface rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info">{"건강"}</button>
    <button onClick={() => scrollTo('yearly')} className="text-left text-sm h-11 px-3 hover:bg-surface rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info">{"올해 포인트"}</button>
    <button onClick={() => scrollTo('advice')} className="text-left text-sm h-11 px-3 hover:bg-surface rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info">{"조언"}</button>
  </div>
</Card>

<Tabs items={tabItems} value={activeTab} onChange={setActiveTab} className="mb-6" />

{/* Content */}
      <div className="space-y-6">
  {visibleSections.map(section => (
    <ResultSectionCard key={section.id} id={section.id} data={section.data} />
  ))}

  {showTraditional && (
    <Accordion title={"사주 원국(천간/지지) 보기"} defaultOpen={false} className="mt-4">
      <div className="space-y-4">
        <div>
          <FiveElementsChart data={result.fiveElements} />
          <p className="text-center text-xs text-text-tertiary mt-2">{"목(木),화(火),토(土),금(金),수(水)"}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border border-border rounded-lg overflow-hidden">
            <thead className="bg-surface">
              <tr>
                <th className="px-3 py-2 border-b border-border"></th>
                <th className="px-3 py-2 border-b border-border">{"연"}</th>
                <th className="px-3 py-2 border-b border-border">{"월"}</th>
                <th className="px-3 py-2 border-b border-border">{"일"}</th>
                <th className="px-3 py-2 border-b border-border">{"시"}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-3 py-2 border-b border-border text-text-secondary">{"천간"}</td>
                <td className="px-3 py-2 border-b border-border text-text-tertiary">{result.pillars?.year?.stem || '-'}</td>
                <td className="px-3 py-2 border-b border-border text-text-tertiary">{result.pillars?.month?.stem || '-'}</td>
                <td className="px-3 py-2 border-b border-border text-text-tertiary">{result.pillars?.day?.stem || '-'}</td>
                <td className="px-3 py-2 border-b border-border text-text-tertiary">{result.pillars?.hour?.stem || '-'}</td>
              </tr>
              <tr>
                <td className="px-3 py-2 text-text-secondary">{"지지"}</td>
                <td className="px-3 py-2 text-text-tertiary">{result.pillars?.year?.branch || '-'}</td>
                <td className="px-3 py-2 text-text-tertiary">{result.pillars?.month?.branch || '-'}</td>
                <td className="px-3 py-2 text-text-tertiary">{result.pillars?.day?.branch || '-'}</td>
                <td className="px-3 py-2 text-text-tertiary">{result.pillars?.hour?.branch || '-'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </Accordion>
  )}
      </div>
      <Modal isOpen={authOpen} onClose={() => { setAuthOpen(false); setPendingSave(false); }} title={"로그인"}>
        <div className="space-y-4">
          <p className="text-body text-text-secondary">저장을 위해 로그인이 필요합니다.</p>
          <div className="space-y-2">
            <Button variant="primary" label="카카오로 로그인" className="w-full" onClick={handleLogin} />
            <Button variant="secondary" label="구글로 로그인" className="w-full" onClick={handleLogin} />
            <Button variant="tertiary" label="이메일로 로그인" className="w-full" onClick={handleLogin} />
          </div>
          <p className="text-caption text-text-tertiary">로그인 후 저장이 자동으로 이어집니다.</p>
        </div>
      </Modal>
    </div>
  );
};

const SavedListScreen = () => {
  const [saved, setSaved] = useState<SajuResult[]>([]);
  const [sortKey, setSortKey] = useState<'latest' | 'oldest' | 'name'>('latest');
  const [filterKey, setFilterKey] = useState<'all' | 'saju' | 'match' | 'birthUnknown'>('all');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => { setSaved(getSavedResults()); }, []);

    const handleRename = (item: SajuResult) => {
    const nextName = window.prompt("이름을 입력해 주세요.", item.userName);
    if (!nextName) return;
    const trimmed = nextName.trim();
    if (!trimmed) return;
    const nextList = renameSavedResult(item.id, trimmed);
    setSaved(nextList);
    setOpenMenuId(null);
  };

  const handleShare = async (item: SajuResult) => {
    const shareText = `${item.userName} 결과\n${item.summary}`;
    // @ts-ignore
    if (navigator?.share) {
      try {
        // @ts-ignore
        await navigator.share({ title: 'SajuMatch', text: shareText });
        return;
      } catch {
        // fall back to copy
      }
    }
    if (navigator?.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareText);
      } catch {
        // no-op
      }
    }
    setOpenMenuId(null);
  };

  const handleDelete = (item: SajuResult) => {
    if (!window.confirm("정말 삭제할까요?")) return;
    const nextList = deleteSavedResult(item.id);
    setSaved(nextList);
    setOpenMenuId(null);
  };

  const filtered = saved.filter(item => {
    if (filterKey === 'saju') return item.type === 'saju';
    if (filterKey === 'match') return item.type === 'match';
    if (filterKey === 'birthUnknown') return item.isBirthTimeUnknown;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortKey === 'name') return a.userName.localeCompare(b.userName);
    if (sortKey === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const sortOptions = [
    { value: 'latest', label: "최신순" },
    { value: 'oldest', label: "오래된순" },
    { value: 'name', label: "이름순" }
  ];

  const filterOptions = [
    { value: 'all', label: "전체" },
    { value: 'saju', label: "사주" },
    { value: 'match', label: "궁합" },
    { value: 'birthUnknown', label: "출생시간 미확인" }
  ];

  return (
    <div className="max-w-result mx-auto px-4 py-6 pb-24">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">{"저장함"}</h1>
      </div>

      <div className="grid gap-3 md:grid-cols-2 mb-6">
        <Select
          label={"정렬"}
          value={sortKey}
          onChange={e => setSortKey(e.target.value as 'latest' | 'oldest' | 'name')}
          options={sortOptions}
        />
        <Select
          label={"필터"}
          value={filterKey}
          onChange={e => setFilterKey(e.target.value as 'all' | 'saju' | 'match' | 'birthUnknown')}
          options={filterOptions}
        />
      </div>

      {sorted.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-[18px] border border-border shadow-sm">
          <Bookmark className="mx-auto text-text-tertiary mb-4" size={48} />
          <h3 className="text-lg font-bold mb-2">{"저장된 결과가 없습니다"}</h3>
          <Button variant="primary" label={"사주 보러가기"} onClick={() => navigate('/saju/input')} className="mx-auto w-fit px-8 mt-4" />
        </div>
      ) : (
        <div className="space-y-4">
          {sorted.map(item => {
            const typeLabel = item.type === 'saju' ? "사주" : "궁합";
            return (
              <Card key={item.id} className="hover:border-brand-primary transition-colors" title={`${typeLabel} - ${item.userName}`}>
                <div className="relative">
                  <button
                    type="button"
                    aria-label="menu"
                    onClick={e => {
                      e.stopPropagation();
                      setOpenMenuId(openMenuId === item.id ? null : item.id);
                    }}
                    className="absolute right-0 top-0 h-11 w-11 inline-flex items-center justify-center text-text-tertiary hover:text-text-secondary hover:bg-surface rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info"
                  >
                    ...
                  </button>

                  {openMenuId === item.id && (
                    <div className="absolute right-0 top-9 z-10 w-32 rounded-lg border border-border bg-white shadow-card">
                      <button
                        type="button"
                        className="w-full text-left h-11 px-3 text-sm hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info"
                        onClick={e => {
                          e.stopPropagation();
                          handleRename(item);
                        }}
                      >
                        {"이름 변경"}
                      </button>
                      <button
                        type="button"
                        className="w-full text-left h-11 px-3 text-sm hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info"
                        onClick={e => {
                          e.stopPropagation();
                          handleShare(item);
                        }}
                      >
                        {"공유"}
                      </button>
                      <button
                        type="button"
                        className="w-full text-left h-11 px-3 text-sm text-state-error hover:bg-state-error/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info"
                        onClick={e => {
                          e.stopPropagation();
                          handleDelete(item);
                        }}
                      >
                        {"삭제"}
                      </button>
                    </div>
                  )}

                  <div
                    onClick={() => {
                      setOpenMenuId(null);
                      navigate(`/saved/${item.id}`);
                    }}
                    className="cursor-pointer pr-8"
                  >
                    <p className="text-sm text-text-secondary line-clamp-2">{item.summary}</p>
                    <p className="text-xs text-text-tertiary mt-3">
                      {item.isBirthTimeUnknown ? "출생시간 미확인" : "출생시간 확인"}
                      {" · "}
                      {new Date(item.createdAt).toLocaleDateString('ko-KR')}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

const SavedDetailScreen = ({ sajuProfile, matchProfile }: { sajuProfile: UserProfile, matchProfile: MatchProfile }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [savedResult, setSavedResult] = useState<SajuResult | null>(null);

  useEffect(() => {
    const found = getSavedResultById(id);
    setSavedResult(found);
  }, [id]);

  if (!savedResult) {
    return (
      <div className="max-w-result mx-auto px-4 py-10 text-center">
        <p className="text-text-secondary mb-4">{"저장된 결과를 찾을 수 없습니다."}</p>
        <Button variant="tertiary" label={"목록으로"} onClick={() => navigate('/saved')} />
      </div>
    );
  }

  return (
    <ResultScreen
      sajuProfile={sajuProfile}
      matchProfile={matchProfile}
      presetResult={savedResult}
      readOnly
    />
  );
};

const MyScreen = () => {
  type LanguageOption = 'ko' | 'en';
  type TextSizeOption = 'default' | 'large';
  const defaultLanguage: LanguageOption = 'ko';
  const defaultTextSize: TextSizeOption = 'default';

  const [language, setLanguage] = useState<LanguageOption>(() => {
    const stored = getLanguageSetting() as LanguageOption | null;
    return stored || defaultLanguage;
  });
  const [textSize, setTextSize] = useState<TextSizeOption>(() => {
    const stored = getTextSizeSetting() as TextSizeOption | null;
    return stored || defaultTextSize;
  });

  useEffect(() => {
    setLanguageSetting(language);
  }, [language]);

  useEffect(() => {
    setTextSizeSetting(textSize);
  }, [textSize]);

  const handleDeleteAll = () => {
    if (!window.confirm("내 데이터를 모두 삭제할까요?")) return;
    clearAllData();
    setLanguage(defaultLanguage);
    setTextSize(defaultTextSize);
  };

  const languageOptions = [
    { value: 'ko', label: "한국어" },
    { value: 'en', label: 'English' }
  ];

  const textSizeOptions = [
    { value: 'default', label: "기본" },
    { value: 'large', label: "크게" }
  ];

  return (
    <div className="max-w-result mx-auto px-4 py-6 pb-24">
      <h1 className="text-2xl font-bold mb-6">{"마이"}</h1>

      <Card title={"설정"}>
        <div className="space-y-4">
          <Select
            label={"언어"}
            value={language}
            onChange={e => setLanguage(e.target.value as LanguageOption)}
            options={languageOptions}
          />
          <Select
            label={"텍스트 크기"}
            value={textSize}
            onChange={e => setTextSize(e.target.value as TextSizeOption)}
            options={textSizeOptions}
          />
        </div>
      </Card>

      <Card title={"데이터"} className="mt-4">
        <p className="text-caption text-text-tertiary mb-3">{"저장된 결과와 로그인 상태를 삭제합니다."}</p>
        <Button
          variant="tertiary"
          label={"내 데이터 삭제"}
          className="w-full border border-state-error text-state-error hover:bg-state-error/10"
          onClick={handleDeleteAll}
        />
      </Card>
    </div>
  );
};
// --- Layout & Nav ---

const TopBar = () => (
  <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-border h-[56px] flex items-center justify-between px-4 max-w-app mx-auto w-full">
    <Link to="/" className="flex items-center gap-2">
      <div className="w-8 h-8 bg-brand-primary rounded-lg flex items-center justify-center">
        <Sparkles className="text-brand-onPrimary" size={18} />
      </div>
      <span className="font-bold text-lg text-text-primary">SajuMatch</span>
    </Link>
    <div className="flex items-center gap-3">
       <button className="h-11 w-11 inline-flex items-center justify-center text-text-secondary hover:bg-surface rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info">
         <User size={20}/>
       </button>
    </div>
  </header>
);

const BottomNav = () => {
  const navItems = [
    { label: '사주', path: '/saju/input', icon: Sparkles },
    { label: '궁합', path: '/match/input', icon: Heart },
    { label: '저장함', path: '/saved', icon: Bookmark },
    { label: '마이', path: '/my', icon: User },
  ];
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-border h-[60px] md:hidden z-50 px-6 flex justify-between items-center pb-safe">
      {navItems.map(item => {
        const isActive = location.pathname.startsWith(item.path.split('/')[1] === '' ? '/' : `/${item.path.split('/')[1]}`);
        return (
          <Link key={item.path} to={item.path} className="flex flex-col items-center justify-center gap-1 min-w-[60px] h-11 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info">
            <item.icon size={22} className={isActive ? 'text-brand-primary fill-current' : 'text-text-tertiary'} />
            <span className={`text-[11px] font-medium ${isActive ? 'text-text-primary' : 'text-text-tertiary'}`}>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
};

// --- App Root ---

const App = () => {
  const [sajuProfile, setSajuProfile] = useState<UserProfile>(initialSajuProfile);
  const [matchProfile, setMatchProfile] = useState<MatchProfile>(initialMatchProfile);

  return (
    <HashRouter>
      <div className="min-h-screen bg-surface font-sans text-text-primary pb-16 md:pb-0">
        <TopBar />
        <main className="w-full max-w-app mx-auto">
          <Routes>
            <Route path="/" element={<HomeScreen />} />
            <Route path="/saju/input" element={<SajuInputScreen profile={sajuProfile} setProfile={setSajuProfile} />} />
            <Route path="/match/input" element={<MatchInputScreen profile={matchProfile} setProfile={setMatchProfile} />} />
            <Route path="/result/:id" element={<ResultScreen sajuProfile={sajuProfile} matchProfile={matchProfile} />} />
            <Route path="/saved" element={<SavedListScreen />} />
              <Route path="/saved/:id" element={<SavedDetailScreen sajuProfile={sajuProfile} matchProfile={matchProfile} />} />
            <Route path="/my" element={<MyScreen />} />
          </Routes>
        </main>
        <BottomNav />
      </div>
    </HashRouter>
  );
};

export default App;




































