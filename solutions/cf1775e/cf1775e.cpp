#include<bits/stdc++.h>
using namespace std;
typedef long long ll;
int t,n;

void sol(){
    scanf("%d",&n);
    ll sum=0,mn=0,mx=0;
    for(int i=1;i<=n;++i){
        int x;
        scanf("%d",&x);
        sum+=x;
        mn=min(mn,sum);
        mx=max(mx,sum);
    }
    printf("%lld\n",mx-mn);
}

int main(){
    scanf("%d",&t);
    while(t--){
        sol();
    }
    return 0;
}
