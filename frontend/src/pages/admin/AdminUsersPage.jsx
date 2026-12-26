import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router'
import { UsersRound } from '../../components/common/icons.js'
import EmptyState from '../../components/common/EmptyState.jsx'
import PagedListStatus from '../../components/common/PagedListStatus.jsx'
import SectionTitle from '../../components/common/SectionTitle.jsx'
import TextField from '../../components/common/TextField.jsx'
import AdminUserItem from '../../features/admin/AdminUserItem.jsx'
import SearchBar from '../../features/admin/SearchBar.jsx'
import { useAnnouncedList } from '../../features/admin/useAnnouncedList.js'
import { listUsers } from '../../services/admin-service.js'
import { msg, t } from '../../i18n/index.js'

const STATES = [
  ['', msg('All accounts')],
  ['waiting', msg('Waiting for approval')],
  ['active', msg('Active')],
  ['inactive', msg('Deactivated')],
]

function Users({ filters }) {
  const { list, announcement, headingRef, change } = useAnnouncedList(
    useCallback((page) => listUsers(filters, page), [filters]),
  )
  return (
    <section aria-labelledby="users">
      <SectionTitle id="users" ref={headingRef} tabIndex={-1} icon={UsersRound}>
        {t('Users')}
      </SectionTitle>
      <p role="status" className="my-4 min-h-6 text-muted">
        {announcement}
      </p>
      {list.status === 'ready' && list.count === 0 && (
        <EmptyState icon={UsersRound}>{t('No accounts match your search.')}</EmptyState>
      )}
      <ul className="card-list">
        {list.items.map((account) => (
          <li key={account.id}>
            <AdminUserItem account={account} onChange={change} />
          </li>
        ))}
      </ul>
      <PagedListStatus list={list} />
    </section>
  )
}

export default function AdminUsersPage() {
  // The overview links here with ?status=waiting.
  const [params] = useSearchParams()
  const status = params.get('status') ?? ''
  const [filters, setFilters] = useState(status ? { status } : {})
  return (
    <>
      <SearchBar label={t('Email')} onSearch={setFilters}>
        <TextField
          label={t('Accounts')}
          name="status"
          as="select"
          defaultValue={status}
          options={STATES.map(([value, label]) => [value, t(label)])}
        />
      </SearchBar>
      <Users key={JSON.stringify(filters)} filters={filters} />
    </>
  )
}
