#include<bits/stdc++.h>
using namespace std;
typedef long long ll;
const int N=1e5+10;
int t,n,q,cnt[N],p[N],x[N];
ll s[N];

ll f(int l,int r){
    return s[r]-s[l-1]-(x[r]^x[l-1]);
}

void sol(){
    scanf("%d%d",&n,&q);
    for(int i=1;i<=n;++i){
        int a;
        scanf("%d",&a);
        s[i]=s[i-1]+a;
        x[i]=x[i-1]^a;
        cnt[i]=cnt[i-1]+(a!=0);
        if(a)p[cnt[i]]=i;
    }
    while(q--){
        int L,R;
        scanf("%d%d",&L,&R);
        ll goal=f(L,R);
        if(!goal){
            printf("%d %d\n",L,L);
            continue;
        }
        int l=cnt[L-1]+1,r=cnt[R];
        int j=r;
        while(j>l && f(p[l],p[j-1])==goal){
            --j;
        }
        int ansl=p[l],ansr=p[j];
        for(int i=l+1;i<=r;++i){
            while(j<=r && f(p[i],p[j])<goal){
                ++j;
            }
            if(j>r)break;
            if(p[j]-p[i]<ansr-ansl)ansl=p[i],ansr=p[j];
        }
        printf("%d %d\n",ansl,ansr);
    }
}

int main(){
    scanf("%d",&t);
    while(t--){
        sol();
    }
    return 0;
}
