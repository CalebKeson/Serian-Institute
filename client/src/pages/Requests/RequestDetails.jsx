// src/pages/Requests/RequestDetails.jsx
// One visitor request or online enquiry: what was asked, who handles it, and the notes.

import React, { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import toast from 'react-hot-toast';
import { Edit, Footprints, Mail, Phone, Trash2 } from 'lucide-react';
import { Badge, Card, Facts, NotFound, ProfileOutline } from '../../components/Common/PageKit';
import { PageHeader } from '../../components/Fees/FeesKit';
import DeleteRequest from '../../components/Requests/DeleteRequest';
import RequestForm from '../../components/Requests/RequestForm';
import { getErrorMessage } from '../../services/courseListAPI';
import { requestAPI } from '../../services/requestAPI';
import { useAuthStore } from '../../stores/authStore';
import { INPUT, LABEL, PAGE, PRIMARY, SECONDARY, SELECT } from '../../utils/feesStyles';
import { nameMoment } from '../../utils/moments';
import { getEnquiryType, getFullSource, getPriority, getPurpose, getRequestStatus, STATUSES } from '../../utils/requests';
import { useSection } from '../../utils/useSection';

const CONTACT = { email: 'Email', phone: 'Phone call', whatsapp: 'WhatsApp', sms: 'SMS' };
const TIME = { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', anytime: 'Any time' };
const ROLES = { admin: 'Admin', instructor: 'Instructor', receptionist: 'Receptionist' };
const LINK = 'inline-flex items-center text-blue-600 hover:text-blue-800 hover:underline break-all';

const isMe = (person, user) => Boolean(person) && person._id === user?._id;
const loadStaff = async () => (await requestAPI.getStaff()).data.data;
const loadNobody = async () => [];

const RequestDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore(state => state.user);
  const isAdmin = user?.role === 'admin';
  const { data: request, failed, reload } = useSection(useCallback(async () => (await requestAPI.getOne(id)).data.data, [id]));
  const { data: staff } = useSection(isAdmin ? loadStaff : loadNobody);
  const [note, setNote] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [open, setOpen] = useState('');

  if (failed) return <NotFound title="This request could not be opened" to="/requests" linkText="Back to requests" />;
  if (request?._id !== id) return <ProfileOutline title="Request" onBack={() => navigate('/requests')} />;

  const isOnline = request.isOnlineEnquiry;
  const isCreator = isMe(request.receptionist, user);
  const canMove = isAdmin || isMe(request.assignedTo, user);
  const goBack = () => navigate(isOnline && isAdmin ? '/enquiries' : '/requests');

  const act = async (change, done) => {
    setIsBusy(true);
    try {
      const { data } = await change();
      toast.success(done || data.message);
      reload();
      setIsBusy(false);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsBusy(false);
      return false;
    }
  };
  const addNote = async (submit) => {
    submit.preventDefault();
    if (note.trim() && await act(() => requestAPI.addNote(id, note))) setNote('');
  };

  const facts = [
    ['Phone', <a href={`tel:${request.visitorPhone.replace(/\s/g, '')}`} className={LINK}><Phone className="w-4 h-4 mr-1.5 flex-shrink-0" />{request.visitorPhone}</a>],
    ['Email', request.visitorEmail && <a href={`mailto:${request.visitorEmail}`} className={LINK}><Mail className="w-4 h-4 mr-1.5 flex-shrink-0" />{request.visitorEmail}</a>],
    isOnline ? ['Asked about', getEnquiryType(request.enquiryType)] : ['Came for', getPurpose(request.purpose)],
    ...(request.courseOfInterestNames?.length ? [['Interested in', request.courseOfInterestNames.join(', ')]] : []),
    ['Department', request.department],
    ...(isOnline ? [
      ['Prefers to be reached by', CONTACT[request.preferredContactMethod]],
      ['Best time', TIME[request.bestTimeToContact]],
      ['Found us through', getFullSource(request)],
      ...(request.utmCampaign ? [['Campaign', request.utmCampaign]] : [])
    ] : [['Recorded by', request.receptionist?.name || 'Someone who has left']])
  ];
  const times = [
    ['Received', nameMoment(request.createdAt)],
    ...(request.convertedToVisit ? [['Came to the college', nameMoment(request.convertedAt) || 'Yes']] : []),
    ...(request.resolvedDate ? [['Done', nameMoment(request.resolvedDate)]] : [])
  ];
  const notes = [...request.notes].reverse();
  // Someone who has left, or is no longer staff, still shows as handling it
  const people = [...(staff || [])];
  if (request.assignedTo && !people.some(({ _id }) => _id === request.assignedTo._id)) people.push(request.assignedTo);

  return (
    <div className={PAGE}>
      <PageHeader
        title={request.visitorName} onBack={goBack}
        note={<span className="flex flex-wrap items-center gap-2">
          {isOnline ? 'Online enquiry' : 'Visitor request'}
          <Badge {...getRequestStatus(request.status)} />
          {request.priority !== 'medium' && <Badge label={`${getPriority(request.priority).label} priority`} color={getPriority(request.priority).color} />}
        </span>}
      >
        {isOnline && !request.convertedToVisit && user?.role !== 'instructor' && (
          <button type="button" onClick={() => act(() => requestAPI.markVisited(id))} disabled={isBusy} className={SECONDARY}>
            <Footprints className="w-4 h-4 mr-2" />They came to the college
          </button>
        )}
        {(isAdmin || isCreator) && <button type="button" onClick={() => setOpen('edit')} className={SECONDARY}><Edit className="w-4 h-4 mr-2" />Correct</button>}
        {isAdmin && <button type="button" onClick={() => setOpen('delete')} className={SECONDARY}><Trash2 className="w-4 h-4 mr-2" />Delete</button>}
      </PageHeader>

      <div className="grid lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2 space-y-5 min-w-0">
          <Card title={isOnline ? 'Their message' : 'What they need'}>
            <p className="text-gray-900 whitespace-pre-line break-words">{request.message || request.description}</p>
            <div className="mt-5 pt-5 border-t border-gray-100"><Facts items={facts} /></div>
          </Card>

          <Card title="Notes" note="What was done or said. Everyone on this request is told.">
            <form onSubmit={addNote}>
              <label htmlFor="note" className="sr-only">New note</label>
              <textarea
                id="note" rows={3} value={note} onChange={event => setNote(event.target.value)}
                placeholder="Such as: called them, they will come on Monday" className={`${INPUT} !h-auto py-2`}
              />
              <div className="mt-2 flex justify-end"><button type="submit" disabled={isBusy || !note.trim()} className={PRIMARY}>Add note</button></div>
            </form>
            {notes.length ? (
              <ul className="mt-4 divide-y divide-gray-100">
                {notes.map(({ _id, content, addedBy, addedAt }) => (
                  <li key={_id} className="py-3 last:pb-0">
                    <p className="text-sm text-gray-900 whitespace-pre-line break-words">{content}</p>
                    <p className="mt-1 text-xs text-gray-500">{addedBy?.name || 'Someone who has left'} · {nameMoment(addedAt)}</p>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-4 text-sm text-gray-500">No notes yet.</p>}
          </Card>
        </div>

        <div className="space-y-5 min-w-0">
          <Card title="Where it stands">
            <div className="space-y-4">
              {canMove && (
                <div>
                  <label htmlFor="status" className={LABEL}>Status</label>
                  <select
                    id="status" value={request.status} disabled={isBusy} className={`${SELECT} w-full`}
                    onChange={({ target: { value } }) => act(() => requestAPI.update(id, { status: value }), `Marked as ${getRequestStatus(value).label.toLowerCase()}`)}
                  >
                    {STATUSES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                  </select>
                </div>
              )}
              {isAdmin ? (
                <div>
                  <label htmlFor="assignedTo" className={LABEL}>Handled by</label>
                  <select
                    id="assignedTo" value={request.assignedTo?._id || ''} disabled={isBusy || !staff} className={`${SELECT} w-full`}
                    onChange={({ target: { value } }) => act(() => requestAPI.assign(id, value))}
                  >
                    <option value="" disabled>Nobody yet</option>
                    {people.map(({ _id, name, role }) => <option key={_id} value={_id}>{name} ({ROLES[role] || role})</option>)}
                  </select>
                  <p className="mt-1 text-sm text-gray-500">They get a notification.</p>
                </div>
              ) : <Facts columns="" items={[['Handled by', request.assignedTo?.name || 'Nobody yet']]} />}
            </div>
          </Card>
          <Card title="When"><Facts items={times} columns="" /></Card>
        </div>
      </div>

      {open === 'edit' && <RequestForm request={request} onClose={() => setOpen('')} onSaved={() => { setOpen(''); reload(); }} />}
      {open === 'delete' && <DeleteRequest request={request} onClose={() => setOpen('')} onDeleted={goBack} />}
    </div>
  );
};

export default RequestDetails;
