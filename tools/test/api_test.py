import os,json,urllib.request as U,http.cookiejar as C,base64,copy
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
B='http://127.0.0.1:8200/api/';jar=C.CookieJar();op=U.build_opener(U.HTTPCookieProcessor(jar));an=U.build_opener();ok=bad=0
def call(m,p,b=None,o=None,h={'X-Admin':'1'}):
  r=U.Request(B+p,method=m,data=None if b is None else (b if isinstance(b,bytes) else json.dumps(b).encode()),headers={'Content-Type':'application/json',**h})
  try: x=(o or op).open(r);return x.status,json.loads(x.read() or b'{}'),x.headers
  except U.HTTPError as e: 
    t=e.read()
    return e.code,json.loads(t) if t[:1]==b'{' else t,e.headers
def t(n,c,x=''):
  global ok,bad
  if c: ok+=1
  else: bad+=1;print('FAIL',n,x)
r=call('GET','admin/session');t('session',r[0]==200 and r[1]['needsSetup'] and r[1]['setupReady'],r)
t('no header',call('GET','admin/session',h={})[0]==403);t('bad origin',call('POST','admin/login',{},h={'X-Admin':'1','Origin':'https://evil.test'})[0]==403)
for p in ('catalogue','enquiries'): t('anon '+p,call('GET','admin/'+p,o=an)[0]==401)
t('anon put',call('PUT','admin/catalogue',{'doc':{}},o=an)[0]==401);t('anon img',call('POST','admin/image',{'data':''},o=an)[0]==401);t('anon del',call('DELETE','admin/enquiries',{'id':1},o=an)[0]==401);t('anon patch',call('PATCH','admin/enquiries',{'id':1},o=an)[0]==401)
t('wrong code',call('POST','admin/setup',{'email':'a@b.co','password':'longpassword12','code':'x'})[0]==403)
t('short pw',call('POST','admin/setup',{'email':'a@b.co','password':'short','code':'test-code-123'})[0]==400)
r=call('POST','admin/setup',{'email':'Owner@Shop.test','password':'longpassword12','code':'test-code-123'});t('setup',r[0]==200,r);ck=r[2]['Set-Cookie'];t('cookie','HttpOnly' in ck and 'SameSite=Strict' in ck,ck)
t('second owner',call('POST','admin/setup',{'email':'z@z.co','password':'longpassword12','code':'test-code-123'},o=an)[0]==409)
r=call('GET','admin/session');t('in',r[1]['signedIn'] and not r[1]['needsSetup'],r)
r=call('GET','admin/catalogue');d=r[1];t('seed',len(d['items'])==5 and d['rev']==0)
d['modifiers']=[{'id':'gift','name':'Gift packing','help':'','min':0,'max':1,'options':[{'id':'box','name':'Box','price':30},{'id':'bag','name':'Bag','price':None}]},{'id':'colour','name':'Colour','help':'','min':1,'max':1,'options':[{'id':'red','name':'Red'},{'id':'green','name':'Green'}]}]
d['items'][0]['variants']=[{'id':'small','name':'Small','price':100,'status':'active'},{'id':'big','name':'Big','price':250,'status':'soldout'}];d['items'][0]['modifiers']=['gift','colour','nope'];d['items'][1]['price']=90;d['items'][4]['status']='hidden'
d['items'][0]['nameMl']=' റോക്കറ്റ് ';d['categories'][0]['nameMl']='';d['items'][0]['variants'][0]['nameMl']='ചെറുത്'
d['combos']=[{'id':'family','name':'Family pack','desc':'','image':'','status':'active','price':500,'lines':[{'item':'rockets','variant':'small','qty':2},{'item':'sparklers','variant':'','qty':5}]},{'id':'hid','name':'With hidden','desc':'','image':'','status':'active','price':5,'lines':[{'item':'multi-shot-cakes','variant':'','qty':1}]}]
r=call('PUT','admin/catalogue',{'doc':d});t('save',r==(200,{'rev':1},r[2]),r);t('conflict',call('PUT','admin/catalogue',{'doc':d})[0]==409);d['rev']=1
r=call('PUT','admin/catalogue',{'doc':d});t('save2',r[1].get('rev')==2,r)
for n,f in {'dup':lambda x:x['items'].append(copy.deepcopy(x['items'][0])),'img':lambda x:x['items'][0].update(image='https://evil/x.png'),'js':lambda x:x['items'][0].update(image='javascript:1'),'price':lambda x:x['items'][0].update(price=-1),'combo item':lambda x:x['combos'][0]['lines'][0].update(item='zz'),'combo var':lambda x:x['combos'][0]['lines'][0].update(variant='zz'),'noname':lambda x:x['items'][0].update(name=' ')}.items():
  y=copy.deepcopy(d);y['rev']=2;f(y);t('reject '+n,call('PUT','admin/catalogue',{'doc':y})[0]==400)
r=call('GET','catalogue',o=an,h={});p=json.dumps(r[1]);t('malayalam',r[1]['items'][0]['nameMl']=='റോക്കറ്റ്' and r[1]['items'][0]['variants'][0]['nameMl']=='ചെറുത്' and 'nameMl' not in r[1]['categories'][0],r[1]['items'][0]);t('public no price','price' not in p,p[:200]);t('public hidden',len(r[1]['items'])==4 and [c['id'] for c in r[1]['combos']]==['family'],r[1]['combos'])
E=lambda **k:call('POST','enquiry',{'name':'Test <b>','phone':'98765 43210','message':"it's; DROP TABLE pz_enquiry;--",'lines':[{'kind':'item','id':'rockets','variant':'small','options':['gift:box','colour:red'],'qty':2,'price':1},{'kind':'combo','id':'family','qty':1}],**k},o=an,h={})
r=E();t('enquiry',r[0]==200,r);t('sold out var',E(lines=[{'kind':'item','id':'rockets','variant':'big','options':['colour:red'],'qty':1}])[0]==400);t('mod required',E(lines=[{'kind':'item','id':'rockets','variant':'small','options':[],'qty':1}])[0]==400);t('mod max',E(lines=[{'kind':'item','id':'rockets','variant':'small','options':['colour:red','colour:green'],'qty':1}])[0]==400);t('hidden item',E(lines=[{'kind':'item','id':'multi-shot-cakes','qty':1}])[0]==400);t('empty',E(lines=[])[0]==400);t('phone',E(phone='12')[0]==400);t('honeypot',E(website='x')[0]==200)
t('bad json',call('POST','enquiry',b'{oops',o=an,h={})[0]==400)
r=call('GET','admin/enquiries?status=all');L=r[1]['list'];t('list',len(L)==1 and r[1]['counts']['new']==1,r);t('server price',L[0]['lines'][0]['price']==130 and L[0]['lines'][0]['options']==['Gift packing: Box','Colour: Red'] and L[0]['lines'][1]['price']==500,L)
r=E(phone='');t('no phone ok',r[0]==200,r);t('bad phone',E(phone='123')[0]==400);call('DELETE','admin/enquiries',{'id':r[1]['id']})
r=call('GET','admin/stats');t('stats',len(r[1]['rows'])==1 and r[1]['rows'][0]['lines'][0]=={'kind':'item','id':'rockets','qty':2,'price':130} and 'phone' not in json.dumps(r[1]) and '98765' not in json.dumps(r[1]),r);t('anon stats',call('GET','admin/stats',o=an)[0]==401)
i=L[0]['id'];t('patch',call('PATCH','admin/enquiries',{'id':i,'status':'contacted'})[0]==200);t('note',call('PATCH','admin/enquiries',{'id':i,'note':'call 5pm'})[0]==200);r=call('GET','admin/enquiries?status=contacted&q=98765');t('filter',r[1]['list'][0]['note']=='call 5pm',r);t('search none',call('GET','admin/enquiries?q=%25')[1]['list']==[]);t('bad status',call('PATCH','admin/enquiries',{'id':i,'status':'paid'})[0]==400)
for k in range(6):E()
t('enquiry limit',E()[0]==429)
import glob
r=call('POST','admin/image',{'type':'image/webp','data':base64.b64encode(open(ROOT+'/site/media/cake.webp','rb').read()).decode()});t('image',r[0]==200,r);x=an.open(B[:-4]+r[1]['image']);t('image back',x.headers['Content-Type']=='image/webp' and x.read()==open(ROOT+'/site/media/cake.webp','rb').read())
t('svg refused',call('POST','admin/image',{'type':'image/webp','data':base64.b64encode(b'<svg onload=1>').decode()})[0]==400);t('big refused',call('POST','admin/image',{'data':base64.b64encode(b'\xff\xd8\xff'+b'0'*700000).decode()})[0]==400)
d['rev']=2;d['items'][0]['image']=r[1]['image'];t('save image',call('PUT','admin/catalogue',{'doc':d})[0]==200)
t('pw wrong',call('POST','admin/password',{'current':'no','next':'anotherlongpass'})[0]==403);t('pw',call('POST','admin/password',{'current':'longpassword12','next':'anotherlongpass'})[0]==200);t('still in',call('GET','admin/session')[1]['signedIn'])
t('delete',call('DELETE','admin/enquiries',{'id':i})[0]==200);t('logout',call('POST','admin/logout',{})[0]==200);t('out',call('GET','admin/catalogue')[0]==401);t('old pw',call('POST','admin/login',{'email':'owner@shop.test','password':'longpassword12'})[0]==403);t('login',call('POST','admin/login',{'email':'OWNER@shop.test','password':'anotherlongpass'})[0]==200)
c=[call('POST','admin/login',{'email':'owner@shop.test','password':'guess%d'%k},o=an)[0] for k in range(12)];t('brute force',c[-1]==429,c)
t('proto',call('GET','admin/constructor')[0]==404)
print('passed',ok,'failed',bad)
