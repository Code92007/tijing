#include<bits/stdc++.h>
using namespace std;
typedef long long ll;
const int N=1e5+10;
int t,n,q,a[N];

void sol(){
    scanf("%d%d",&n,&q);
    ll sum=0;
    int x=0;
    for(int i=1;i<=n;++i){
        scanf("%d",&a[i]);
        sum+=a[i];
        x^=a[i];
    }
    int L,R;
    scanf("%d%d",&L,&R);
    ll goal=sum-x;
    int ansl=L,ansr=R;
    sum=0,x=0;
    for(int l=L,r=L;r<=R;++r){
        sum+=a[r];
        x^=a[r];
        while(l<=r && sum-x==goal){
            if(r-l<ansr-ansl)ansl=l,ansr=r;
            sum-=a[l];
            x^=a[l];
            ++l;
        }
    }
    printf("%d %d\n",ansl,ansr);
}

int main(){
    scanf("%d",&t);
    while(t--){
        sol();
    }
    return 0;
}
